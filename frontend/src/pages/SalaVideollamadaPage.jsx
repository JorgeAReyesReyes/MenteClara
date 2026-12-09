import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import api, { getAccessToken } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function SalaVideollamadaPage() {
  const { salaUuid } = useParams();
  const { usuario, cargando } = useAuth();
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const usuarioId = usuario?.id;

  useEffect(() => {
    // Espera a que la sesión esté lista: el socket necesita el token de acceso.
    if (!usuarioId) return undefined;

    let cancelado = false;
    let stream = null;
    let pc = null;
    const candidatosPendientes = [];

    const socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
      withCredentials: true,
      auth: { token: getAccessToken() }
    });
    socketRef.current = socket;

    socket.on('connect_error', (err) => setError(err.message || 'No se pudo conectar con la sala'));
    socket.on('nuevo_mensaje', (msg) => setMensajes((prev) => [...prev, msg]));

    const aplicarCandidatosPendientes = async () => {
      while (candidatosPendientes.length) {
        try { await pc.addIceCandidate(candidatosPendientes.shift()); } catch (e) { console.warn('ICE:', e.message); }
      }
    };

    async function iniciar() {
      try {
        // 1) Todo el WebRTC y sus listeners se preparan ANTES de unirse a la sala; antes el
        //    "unirse_sala" salía de inmediato y la otra persona podía enviar su oferta
        //    cuando aún no había listeners (la llamada nunca conectaba).
        try {
          const { data } = await api.get('/videollamada/ice');
          pc = new RTCPeerConnection({ iceServers: data.iceServers });

          pc.ontrack = (event) => {
            if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
          };
          pc.onicecandidate = (event) => {
            if (event.candidate) socket.emit('webrtc_ice_candidate', { salaUuid, candidate: event.candidate });
          };

          socket.on('usuario_conectado', async () => {
            try {
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              socket.emit('webrtc_offer', { salaUuid, offer });
            } catch (e) { console.warn('Oferta:', e.message); }
          });
          socket.on('webrtc_offer', async ({ offer }) => {
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(offer));
              await aplicarCandidatosPendientes();
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              socket.emit('webrtc_answer', { salaUuid, answer });
            } catch (e) { console.warn('Respuesta:', e.message); }
          });
          socket.on('webrtc_answer', async ({ answer }) => {
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(answer));
              await aplicarCandidatosPendientes();
            } catch (e) { console.warn('Answer:', e.message); }
          });
          socket.on('webrtc_ice_candidate', async ({ candidate }) => {
            // Un candidato puede llegar antes que la descripción remota: se guarda hasta que exista.
            if (!pc.remoteDescription) { candidatosPendientes.push(candidate); return; }
            try { await pc.addIceCandidate(candidate); } catch (e) { console.warn('ICE:', e.message); }
          });

          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          if (cancelado) { stream.getTracks().forEach((t) => t.stop()); return; }
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));
        } catch (err) {
          console.warn('Cámara/micrófono no disponibles, usando solo chat:', err.message);
        }
        if (cancelado) return;

        // 2) Ya con todo listo, se entra a la sala (el servidor valida que seas parte de la cita).
        socket.emit('unirse_sala', { salaUuid }, (resp) => {
          if (cancelado) return;
          if (!resp?.ok) { setError(resp?.error || 'No tienes acceso a esta sala'); return; }
          setMensajes(resp.mensajes || []);
        });
      } catch (err) {
        console.warn('Error iniciando la sala:', err.message);
        setError('No se pudo iniciar la sala');
      }
    }

    iniciar();

    return () => {
      cancelado = true;
      socket.disconnect();
      // Sin esto la cámara seguía encendida al salir de la sala.
      stream?.getTracks().forEach((t) => t.stop());
      pc?.close();
    };
  }, [salaUuid, usuarioId]);

  const enviarMensaje = (e) => {
    e.preventDefault();
    if (!texto.trim() || !socketRef.current) return;
    // El servidor identifica al remitente y la cita a partir del token y de la sala.
    socketRef.current.emit('enviar_mensaje', { salaUuid, contenido: texto });
    setTexto('');
  };

  if (cargando) return <div className="p-10 text-center">Cargando…</div>;
  if (!usuario) return <div className="p-10 text-center">Inicia sesión para entrar a la sala.</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-4">
        <h2 className="text-xl font-bold">Sala de Orientación Virtual</h2>
        {error && <div className="bg-rose-50 text-rose-700 text-sm p-3 rounded-lg">{error}</div>}
        <div className="grid grid-cols-2 gap-4 bg-slate-900 p-4 rounded-2xl">
          <video ref={localVideoRef} autoPlay muted playsInline className="w-full rounded-xl bg-slate-800 aspect-video object-cover" />
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full rounded-xl bg-slate-800 aspect-video object-cover" />
        </div>
      </div>

      <div className="bg-white border rounded-2xl p-4 flex flex-col h-[460px]">
        <h3 className="font-bold border-b pb-2 mb-3">Chat de la sesión</h3>
        <div className="flex-1 overflow-y-auto space-y-2 text-sm">
          {mensajes.map((m, i) => (
            <div key={`${m.enviado_en}-${i}`} className="bg-slate-100 p-2.5 rounded-lg">
              <span className="font-semibold text-sky-700">{m.remitenteNombre}: </span>
              <span>{m.contenido}</span>
            </div>
          ))}
        </div>
        <form onSubmit={enviarMensaje} className="mt-3 flex gap-2">
          <input
            type="text"
            placeholder="Escribe un mensaje..."
            className="flex-1 border rounded-lg px-3 py-2 text-sm"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm">
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
}

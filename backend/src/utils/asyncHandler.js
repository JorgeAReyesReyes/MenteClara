// Express 4 no captura promesas rechazadas en handlers async: sin esto un error de BD
// termina como "unhandledRejection" y puede tumbar el proceso.
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function envolverRouter(router) {
  ['get', 'post', 'put', 'patch', 'delete'].forEach((metodo) => {
    const original = router[metodo].bind(router);
    router[metodo] = (ruta, ...handlers) =>
      original(ruta, ...handlers.map((h) => (typeof h === 'function' && h.length < 4 ? asyncHandler(h) : h)));
  });
  return router;
}

module.exports = { asyncHandler, envolverRouter };

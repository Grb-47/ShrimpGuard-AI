export function validate(schemas) {
  return function validateRequest(req, res, next) {
    try {
      if (schemas.body) {
        req.validatedBody = schemas.body.parse(req.body ?? {});
      }
      if (schemas.query) {
        req.validatedQuery = schemas.query.parse(req.query ?? {});
      }
      if (schemas.params) {
        req.validatedParams = schemas.params.parse(req.params ?? {});
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

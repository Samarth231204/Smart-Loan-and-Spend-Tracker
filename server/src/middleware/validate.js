export const validate = (schema, source = 'body') => (req, res, next) => {
    req.validated = schema.parse(req[source]);
    next();
  };
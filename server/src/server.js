import { app } from './app.js';

const PORT = process.env.PORT || 4000;

app.listen(PORT, (err) => {
  if (err) {
    console.error(`Could not start the API on port ${PORT}: ${err.message}`);
    process.exit(1);
  }
  console.log(`API running on http://localhost:${PORT}`);
});
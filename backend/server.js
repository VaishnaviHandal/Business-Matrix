const { app, dbReady } = require('./app');

const port = process.env.PORT || 4000;

dbReady
  .then(() => {
    app.listen(port, () => {
      console.log(`B-Matrix backend listening on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('Failed to start server due to DB connection error:', error);
    process.exit(1);
  });

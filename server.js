import app from './src/app.js';

const PORT = Number(process.env.PORT) || 3000;

const server = app.listen(PORT, () => {
  console.log(`Agendaku berjalan di http://localhost:${PORT}`);
});

function shutdown(signal) {
  console.log(`\nMenerima ${signal}, menutup server...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

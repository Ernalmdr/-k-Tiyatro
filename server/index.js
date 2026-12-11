'use strict';

const { createAppServer } = require('./app');

const PORT = Number(process.env.PORT || 3000);
const { server } = createAppServer();

server.listen(PORT, () => {
  console.log(`İKÇÜ Tiyatro Topluluğu API & Web sunucusu çalışıyor: http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

const { initDb, newAdminPassword } = require('./db');

initDb()
  .then(async () => {
    console.log(`New admin password: ${await newAdminPassword()}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

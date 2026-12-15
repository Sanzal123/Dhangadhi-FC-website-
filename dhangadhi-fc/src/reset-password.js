const { initDb, newAdminPassword } = require('./db');

initDb()
  .then(async () => console.log(`New admin password: ${await newAdminPassword()}`))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

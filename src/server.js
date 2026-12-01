require('dotenv').config();
const { jwtSecret } = require('./config/jwt');

jwtSecret();

const app = require('./app');

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log('API rodando na porta ' + port);
});

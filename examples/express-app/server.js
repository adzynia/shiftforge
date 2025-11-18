const express = require('express');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({ message: 'Hello from Express!' });
});

app.get('/users/:id', (req, res) => {
  const userId = req.params.id;
  res.json({ id: userId, name: 'John Doe' });
});

app.post('/users', (req, res) => {
  const userData = req.body;
  res.status(201).json({ id: 1, ...userData });
});

app.get('/search', (req, res) => {
  const query = req.query.q;
  res.json({ query, results: [] });
});

app.listen(3000, () => {
  console.log('Express server running on port 3000');
});

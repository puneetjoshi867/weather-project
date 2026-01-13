const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());

// serve frontend
app.use('/', express.static(path.join(__dirname, '..', 'frontend')));

// handle signup
app.post('/signup', (req, res) => {
	const user = req.body;
	// ...existing code...
	console.log('Signup received:', user);
	// TODO: persist user
	res.status(200).send('Signup successful');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
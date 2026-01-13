const express = require('express');
const app = express();

app.get('/weather', (req, res) => {
	const city = req.query.city || 'Unknown';
	// demo response
	res.json({
		city,
		tempC: 25,
		condition: 'Sunny',
		ts: Date.now()
	});
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Weather backend on ${PORT}`));

(function () {
	const status = document.getElementById('status');
	const btnSub = document.getElementById('btn-sub');
	const btnUnsub = document.getElementById('btn-unsub');
	const btnTest = document.getElementById('btn-test');

	function log(s) { status.textContent = s; }

	function urlBase64ToUint8Array(base64String) {
		const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
		const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
		const rawData = atob(base64);
		return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
	}

	async function getPublicKey() {
		const res = await fetch('/api/push/publicKey');
		if (!res.ok) throw new Error('no public key');
		const { publicKey } = await res.json();
		return publicKey;
	}

	async function registerSW() {
		if (!('serviceWorker' in navigator)) throw new Error('No serviceWorker');
		return navigator.serviceWorker.register('/service-worker.js');
	}

	async function getSubscription() {
		const reg = await navigator.serviceWorker.getRegistration();
		if (!reg) return null;
		return reg.pushManager.getSubscription();
	}

	async function updateUI() {
		try {
			const sub = await getSubscription();
			if (sub) log('Subscribed: ' + sub.endpoint);
			else log('Not subscribed');
		} catch (err) {
			log('Error checking subscription');
		}
	}

	async function subscribe() {
		try {
			log('Requesting permission...');
			const permission = await Notification.requestPermission();
			if (permission !== 'granted') throw new Error('Permission denied');

			const publicKey = await getPublicKey();
			const reg = await registerSW();

			const sub = await reg.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: urlBase64ToUint8Array(publicKey)
			});

			await fetch('/api/push/subscribe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(sub)
			});
			log('Subscribed successfully');
			await updateUI();
		} catch (err) {
			log('Subscribe failed: ' + (err.message || err));
		}
	}

	async function unsubscribe() {
		try {
			const reg = await navigator.serviceWorker.getRegistration();
			if (!reg) { log('No service worker registered'); return; }
			const sub = await reg.pushManager.getSubscription();
			if (!sub) { log('Not subscribed'); return; }

			await fetch('/api/push/unsubscribe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ endpoint: sub.endpoint })
			});
			await sub.unsubscribe();
			log('Unsubscribed');
			await updateUI();
		} catch (err) {
			log('Unsubscribe failed: ' + (err.message || err));
		}
	}

	async function sendTest() {
		try {
			await fetch('/api/push/notify-all', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ title: 'Test', body: 'This is a test notification', url: '/' })
			});
			log('Test notification sent (server will deliver to saved subscriptions)');
		} catch (err) {
			log('Send test failed');
		}
	}

	btnSub.addEventListener('click', subscribe);
	btnUnsub.addEventListener('click', unsubscribe);
	btnTest.addEventListener('click', sendTest);

	window.addEventListener('load', () => {
		updateUI().catch(() => log('Init failed'));
	});
})();
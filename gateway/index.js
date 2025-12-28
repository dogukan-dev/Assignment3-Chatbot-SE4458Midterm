import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();

app.use(
    '/api',
    createProxyMiddleware({
        target: 'http://localhost:3001/chat',
        changeOrigin: true,
    })
);

app.use(
    '/',
    createProxyMiddleware({
        target: 'http://localhost:3000',
        changeOrigin: true,
        ws: true, // important for HMR
    })
);


app.listen(3002, () => {
    console.log('Gateway running on http://localhost:3002');
});

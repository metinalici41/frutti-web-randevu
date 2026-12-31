FROM nginx:1.27-alpine
RUN rm -rf /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html demo.html mzprive.html styles.css app.js demo-session.js panel.html demo-panel.html mzprive-panel.html panel.css panel.js hero.jpg demo-og.png favicon.svg apple-touch-icon.png icon-192.png icon-512.png manifest.json panel-manifest.json mzprive-manifest.json mzprive-panel-manifest.json /usr/share/nginx/html/
COPY gallery /usr/share/nginx/html/gallery
EXPOSE 80

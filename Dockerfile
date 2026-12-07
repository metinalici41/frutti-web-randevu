FROM nginx:1.27-alpine
RUN rm -rf /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html styles.css app.js hero.jpg /usr/share/nginx/html/
COPY gallery /usr/share/nginx/html/gallery
EXPOSE 80

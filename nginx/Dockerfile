FROM nginx:1.28-alpine

COPY templates /etc/nginx/site-templates
COPY configure-nginx.sh /usr/local/bin/configure-nginx
COPY docker-entrypoint.d /docker-entrypoint.d

RUN chmod +x /usr/local/bin/configure-nginx /docker-entrypoint.d/*.sh

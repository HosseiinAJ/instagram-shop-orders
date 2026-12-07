
#!/bin/sh
set -eu

case "${DOMAIN:-}" in
  ""|*[!A-Za-z0-9.-]*)
    echo "DOMAIN must contain only letters, numbers, dots, and hyphens." >&2
    exit 1
    ;;
esac

case "${WWW_DOMAIN:-}" in
  ""|*[!A-Za-z0-9.-]*)
    echo "WWW_DOMAIN must contain only letters, numbers, dots, and hyphens." >&2
    exit 1
    ;;
esac

if [ "$DOMAIN" = "$WWW_DOMAIN" ]; then
  echo "DOMAIN and WWW_DOMAIN must be different hostnames." >&2
  exit 1
fi

certificate_path="/etc/letsencrypt/live/${DOMAIN}/fullchain.pem"
template_path="/etc/nginx/site-templates/http.conf.template"

if [ -f "$certificate_path" ]; then
  template_path="/etc/nginx/site-templates/https.conf.template"
fi

envsubst '${DOMAIN} ${WWW_DOMAIN}' < "$template_path" > /etc/nginx/conf.d/default.conf

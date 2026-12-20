#!/bin/sh
set -eu

# Для внешнего домена в том tls помещают сертификат сервера и его ключ.
cd /etc/nginx/tls
if [ ! -f fullchain.pem ] && [ ! -f privkey.pem ]; then
    umask 077
    openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
        -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1' \
        -keyout privkey.pem -out fullchain.pem
fi

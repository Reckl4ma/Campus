FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && cat node_modules/@fontsource-variable/inter/LICENSE node_modules/lucide-vue-next/LICENSE node_modules/vue/LICENSE > dist/licenses.txt

FROM nginx:stable-alpine
RUN apk add --no-cache openssl
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 certificate.sh /docker-entrypoint.d/15-certificate.sh
COPY --from=build /app/dist /usr/share/nginx/html

# Builds the Povesteca SPA and serves it with nginx.
# The build context is the repo root; run from the repo root:
#   docker compose -f selfhost/docker-compose.yml up -d --build
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY selfhost/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080

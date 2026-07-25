# ---- Build stage ----
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Vite inlines these at BUILD time, not runtime — that's why they're build
# args here rather than container env vars. VITE_API_BASE_URL defaults to ""
# (same-origin), which is what makes the nginx reverse-proxy below work.
ARG VITE_NEW_UI=true
ARG VITE_API_BASE_URL=
ENV VITE_NEW_UI=$VITE_NEW_UI
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# ---- Runtime stage ----
FROM nginx:1.27-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

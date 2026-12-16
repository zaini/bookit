# Runs bookit anywhere that runs containers (Railway, Fly, Render, a VPS). Hosts that build Node apps directly
# don't need this: `npm run build` then `npm start` is enough.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
EXPOSE 3000
CMD ["npm", "start"]

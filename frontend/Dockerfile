FROM node:22-alpine as build
WORKDIR /app/frontend
ARG VITE_API_ORIGIN=http://localhost/api
ENV VITE_API_ORIGIN=$VITE_API_ORIGIN
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

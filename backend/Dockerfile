FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm install
COPY . .
RUN npm run build -w @lakatz/shared
RUN npm run prisma:generate -w @lakatz/api
RUN npm run build -w @lakatz/api
EXPOSE 4000
CMD ["npm", "run", "start", "-w", "@lakatz/api"]

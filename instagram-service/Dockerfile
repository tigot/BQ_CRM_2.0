FROM node:22-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

# Create sessions directory and ensure it exists after copy
RUN mkdir -p sessions_data

EXPOSE 3002

CMD ["npm", "start"]

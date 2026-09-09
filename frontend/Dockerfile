# Define the base image for the build stage
FROM node:24-alpine AS build

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and package-lock.json to the working directory
COPY package*.json ./

# Install dependencies using npm ci for a clean install
RUN npm ci

# Copy the rest of the application code to the working directory
COPY . .

# Build the application using npm run build
RUN npm run build

# Define the base image for the production stage
FROM nginx:alpine

# copy the built application from the build stage to the nginx html directory
COPY --from=build /app/dist /usr/share/nginx/html

# Expose port 80 for the application
EXPOSE 80

# Start the nginx server in the foreground
CMD ["nginx", "-g", "daemon off;"]



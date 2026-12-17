import { apiRequest } from "./client.js";

const PATH = "/api/locations";

export const fetchLocations = () => apiRequest(PATH);
export const createLocation = (location) => apiRequest(PATH, { method: "POST", body: location });
export const updateLocation = (id, location) => apiRequest(`${PATH}/${id}`, { method: "PUT", body: location });
export const deleteLocation = (id) => apiRequest(`${PATH}/${id}`, { method: "DELETE" });

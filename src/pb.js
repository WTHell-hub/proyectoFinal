// mobile/src/pb.js
import PocketBase from 'pocketbase';

// Asegúrate de que esta sea la URL de tu backend local
export const pb = new PocketBase('http://127.0.0.1:8090'); 

// Deshabilitar la autocancelación para evitar problemas en peticiones simultáneas
pb.autoCancellation(false);
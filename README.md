# AgroAcopio - Plataforma de Gestión de Centro de Acopio

Este proyecto es una solución para la gestión de un centro de acopio agropecuario, compuesto por un backend central y una aplicación móvil para los productores.

## 🛠️ Tecnologías Utilizadas

*   **Backend:** PocketBase (v0.23.0)
*   **Aplicación Móvil:** React (v18.2.0) + Vite + Capacitor (para compilación a Android)
*   **Nota de adaptación:** La prueba original solicitaba Flutter para la app móvil. Para este proyecto, se optó por React (con Capacitor) para unificar el stack en JavaScript, facilitando el desarrollo rápido y la integración con el SDK de PocketBase.
*   **Panel Web:** Omitido por alcance del proyecto (el backend cubre las validaciones y la app móvil consume la API).

## 📋 Requisitos Previos

*   [Node.js](https://nodejs.org/) (v18 o superior)
*   [PocketBase](https://pocketbase.io/) (v0.23.0)
*   [Android Studio](https://developer.android.com/studio) (para generar el APK)

## 🚀 Cómo levantar el proyecto desde cero

El proyecto debe levantarse en el siguiente orden: **Backend** y luego **App Móvil**.

### 1. Levantar el Servidor (Backend)

1.  Abre una terminal y navega a la carpeta del backend:
    ```bash
    cd pocketbase
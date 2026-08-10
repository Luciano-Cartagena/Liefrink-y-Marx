// Placeholder para API de contacto
// Por ahora solo retorna un mensaje, en el futuro se implementará el backend

export async function POST({ request }) {
  // TODO: Implementar lógica de backend
  // - Validar datos del formulario
  // - Enviar email
  // - Guardar en base de datos
  
  return new Response(
    JSON.stringify({ 
      success: false, 
      message: 'Formulario en desarrollo. Por favor contacte por email.' 
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json'
      }
    }
  );
}
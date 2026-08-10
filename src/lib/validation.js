/**
 * Utilidades de validación para formularios
 */

// Validación de email
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validación de teléfono argentino
export function isValidPhone(phone) {
  if (!phone) return true; // Opcional
  // Acepta formatos: 11-1234-5678, 011-1234-5678, 1112345678, etc.
  const phoneRegex = /^[\d\s\-\(\)]+$/;
  const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
  return phoneRegex.test(phone) && cleanPhone.length >= 8 && cleanPhone.length <= 15;
}

// Validación de código postal argentino
export function isValidZipCode(zipCode) {
  if (!zipCode) return true; // Opcional
  // Formato argentino: 4 dígitos o letra + 4 dígitos
  const zipRegex = /^[A-Z]?\d{4}$/i;
  return zipRegex.test(zipCode);
}

// Validación de campo requerido
export function isRequired(value) {
  return value && value.trim().length > 0;
}

// Validación de longitud mínima
export function minLength(value, min) {
  if (!value) return true; // Si es opcional
  return value.trim().length >= min;
}

// Validación de longitud máxima
export function maxLength(value, max) {
  if (!value) return true;
  return value.trim().length <= max;
}

// Validador de formulario de clientes
export function validateClientForm(data) {
  const errors = {};
  
  // Nombre (requerido, 2-100 caracteres)
  if (!isRequired(data.name)) {
    errors.name = 'El nombre es obligatorio';
  } else if (!minLength(data.name, 2)) {
    errors.name = 'El nombre debe tener al menos 2 caracteres';
  } else if (!maxLength(data.name, 100)) {
    errors.name = 'El nombre no puede exceder 100 caracteres';
  }
  
  // Email (requerido, formato válido)
  if (!isRequired(data.email)) {
    errors.email = 'El email es obligatorio';
  } else if (!isValidEmail(data.email)) {
    errors.email = 'El formato del email no es válido';
  }
  
  // Teléfono (opcional, formato válido)
  if (data.phone && !isValidPhone(data.phone)) {
    errors.phone = 'El formato del teléfono no es válido';
  }
  
  // Celular (opcional, formato válido)
  if (data.mobile && !isValidPhone(data.mobile)) {
    errors.mobile = 'El formato del celular no es válido';
  }
  
  // Empresa (opcional, máximo 100 caracteres)
  if (data.company && !maxLength(data.company, 100)) {
    errors.company = 'El nombre de la empresa no puede exceder 100 caracteres';
  }
  
  // Dirección (requerida, 5-200 caracteres)
  if (!isRequired(data.address)) {
    errors.address = 'La dirección es obligatoria';
  } else if (!minLength(data.address, 5)) {
    errors.address = 'La dirección debe tener al menos 5 caracteres';
  } else if (!maxLength(data.address, 200)) {
    errors.address = 'La dirección no puede exceder 200 caracteres';
  }
  
  // Ciudad (opcional, máximo 50 caracteres)
  if (data.city && !maxLength(data.city, 50)) {
    errors.city = 'El nombre de la ciudad no puede exceder 50 caracteres';
  }
  
  // Provincia (opcional, máximo 50 caracteres)
  if (data.state && !maxLength(data.state, 50)) {
    errors.state = 'El nombre de la provincia no puede exceder 50 caracteres';
  }
  
  // Código postal (opcional, formato válido)
  if (data.zipCode && !isValidZipCode(data.zipCode)) {
    errors.zipCode = 'El formato del código postal no es válido (ej: 1234 o C1234)';
  }
  
  // Tipo de central (DEPRECATED - ahora opcional, se usa la tabla cliente_centrales)
  // if (!isRequired(data.tipoCentral)) {
  //   errors.tipoCentral = 'El tipo de central es obligatorio';
  // }
  
  // Submodelo (opcional, máximo 50 caracteres)
  if (data.submodelo && !maxLength(data.submodelo, 50)) {
    errors.submodelo = 'El submodelo no puede exceder 50 caracteres';
  }
  
  // Persona de contacto (opcional, máximo 100 caracteres)
  if (data.contactPerson && !maxLength(data.contactPerson, 100)) {
    errors.contactPerson = 'El nombre de contacto no puede exceder 100 caracteres';
  }
  
  // Notas (opcional, máximo 500 caracteres)
  if (data.notes && !maxLength(data.notes, 500)) {
    errors.notes = 'Las notas no pueden exceder 500 caracteres';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

// Validación en tiempo real para un campo específico
export function validateField(fieldName, value, allData = {}) {
  const errors = {};
  
  switch (fieldName) {
    case 'name':
      if (!isRequired(value)) {
        errors.name = 'El nombre es obligatorio';
      } else if (!minLength(value, 2)) {
        errors.name = 'El nombre debe tener al menos 2 caracteres';
      } else if (!maxLength(value, 100)) {
        errors.name = 'El nombre no puede exceder 100 caracteres';
      }
      break;
      
    case 'email':
      if (!isRequired(value)) {
        errors.email = 'El email es obligatorio';
      } else if (!isValidEmail(value)) {
        errors.email = 'El formato del email no es válido';
      }
      break;
      
    case 'phone':
      if (value && !isValidPhone(value)) {
        errors.phone = 'El formato del teléfono no es válido';
      }
      break;
      
    case 'mobile':
      if (value && !isValidPhone(value)) {
        errors.mobile = 'El formato del celular no es válido';
      }
      break;
      
    case 'address':
      if (!isRequired(value)) {
        errors.address = 'La dirección es obligatoria';
      } else if (!minLength(value, 5)) {
        errors.address = 'La dirección debe tener al menos 5 caracteres';
      } else if (!maxLength(value, 200)) {
        errors.address = 'La dirección no puede exceder 200 caracteres';
      }
      break;
      
    case 'zipCode':
      if (value && !isValidZipCode(value)) {
        errors.zipCode = 'El formato del código postal no es válido (ej: 1234 o C1234)';
      }
      break;
      
    case 'tipoCentral':
      // DEPRECATED - ahora opcional, se usa la tabla cliente_centrales
      // if (!isRequired(value)) {
      //   errors.tipoCentral = 'El tipo de central es obligatorio';
      // }
      break;
  }
  
  return errors[fieldName] || null;
}

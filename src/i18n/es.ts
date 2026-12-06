import type { UsernameProblem } from '../lib/username'
import type { CuringMethod } from '../features/pieces/types'

export const es = {
  appName: 'Control de Curado',
  nav: {
    dashboard: 'Mis piezas',
    newPiece: 'Nueva pieza',
  },
  theme: {
    toDark: 'Activar modo oscuro',
    toLight: 'Activar modo claro',
  },
  dashboard: {
    title: 'Mis piezas',
    emptyTitle: 'Todavía no hay piezas',
    emptyText: 'Agrega tu primera pieza para empezar a controlar el proceso.',
  },
  status: {
    curing: 'Curando',
    drying: 'Secando',
    ready: 'Lista',
  },
  card: {
    curingEnds: (distance: string) => `Termina el curado ${distance}`,
    curingDone: 'Curado completo: lista para pasar al secado',
    weightLoss: (pct: number) => `Pérdida de peso: ${pct} %`,
    weightLossWithTarget: (pct: number, target: number) =>
      `Pérdida de peso: ${pct} % de ${target} %`,
    noWeighIns: 'Todavía sin pesajes',
  },

  newPiece: {
    title: 'Nueva pieza',
    type: 'Tipo de pieza',
    typePlaceholder: 'Elegí un tipo',
    addType: '+ Agregar otro tipo',
    newTypeLabel: 'Nombre del nuevo tipo',
    weight: 'Peso (kg)',
    thickness: 'Grosor (cm)',
    thicknessHint: 'Opcional, pero mejora mucho la estimación del curado.',
    method: 'Método de curado',
    equilibriumHint:
      'La sal se calcula como un % del peso de la pieza (habitualmente 2 a 3 %), en bolsa y en la heladera.',
    startDate: 'Inicio del curado',
    estimatedHours: 'Horas de curado',
    estimateRange: (min: number, max: number, days: string) =>
      `Rango estimado: ${min} a ${max} h (${days} días)`,
    estimateFromWeight:
      'Estimación aproximada solo con el peso (24 h por kg). Agregá el grosor para un cálculo mejor.',
    restoreSuggestion: 'Usar valor sugerido',
    detail: 'Detalles del curado',
    detailHint: 'Por ejemplo: cantidad de sal, azúcar, salitre, especias.',
    save: 'Guardar pieza',
    saving: 'Guardando...',
  },
  curingMethods: {
    'dry-salt': 'Solo sal',
    'salt-sugar': 'Sal y azúcar',
    equilibrium: 'Equilibrio',
    brine: 'Salmuera',
    other: 'Otro',
  } satisfies Record<CuringMethod, string>,

  detail: {
    notFound: 'No encontramos esta pieza.',
    back: '← Volver',
    initialWeight: 'Peso inicial',
    thickness: 'Grosor',
    method: 'Método de curado',
    curingStart: 'Inicio del curado',
    curingEnd: 'Fin estimado del curado',
    curingDetail: 'Detalles del curado',
    dryingType: 'Tipo de secado',
    dryingStart: 'Inicio del secado',
    seasoning: 'Condimentos',
    targetLoss: 'Pérdida objetivo',
    targetWeight: 'Peso objetivo',
    curingDoneBanner: 'El curado terminó. Ya podés pasar la pieza al secado.',
    delete: 'Eliminar pieza',
    confirmDelete: '¿Eliminar esta pieza y todos sus pesajes? No se puede deshacer.',
  },
  drying: {
    title: 'Pasar al secado',
    type: 'Tipo de secado',
    typePlaceholder: 'Elegí un tipo',
    addType: '+ Agregar otro tipo',
    newTypeLabel: 'Nombre del nuevo tipo',
    seasoning: 'Condimentos agregados',
    seasoningHint: 'Por ejemplo: pimentón, ajo, pimienta, orégano.',
    startDate: 'Inicio del secado',
    targetLoss: 'Pérdida de peso objetivo (%)',
    targetLossHint: 'Un valor habitual es 35 %. Podés cambiarlo.',
    submit: 'Empezar secado',
    markReady: 'Marcar como lista',
    confirmReady: '¿Marcar esta pieza como lista?',
  },
  weighIns: {
    title: 'Pesajes',
    date: 'Fecha',
    weight: 'Peso (g)',
    temperature: 'Temperatura (°C)',
    humidity: 'Humedad (%)',
    optional: 'Opcional',
    add: 'Agregar pesaje',
    empty: 'Todavía no hay pesajes.',
    loss: (pct: number) => `−${pct} %`,
    remove: 'Borrar pesaje',
    targetReached: '¡Alcanzó la pérdida objetivo!',
  },
  label: {
    title: 'Etiqueta',
    hint: 'Código para identificar la pieza. Podés escribirlo en la etiqueta física.',
    taken: 'Ya existe otra pieza con esa etiqueta.',
    edit: 'Editar etiqueta',
    save: 'Guardar',
    cancel: 'Cancelar',
  },
  auth: {
    welcome: 'Bienvenido,',
    logout: 'Salir',
    loginTitle: 'Iniciar sesión',
    registerTitle: 'Crear cuenta',
    email: 'Correo electrónico',
    password: 'Contraseña',
    passwordHint: 'Mínimo 8 caracteres.',
    repeatPassword: 'Repetir contraseña',
    passwordsDiffer: 'Las contraseñas no coinciden.',
    submitLogin: 'Entrar',
    submitRegister: 'Crear cuenta',
    busy: 'Un momento...',
    toRegister: '¿No tenés cuenta? Creá una',
    toLogin: '¿Ya tenés cuenta? Iniciá sesión',
    checkEmail:
      'Te enviamos un correo para confirmar tu cuenta. Abrí el enlace y después iniciá sesión.',
    usernameTitle: 'Elegí tu nombre de usuario',
    usernameHint: 'De 3 a 20 caracteres: letras, números y guion bajo (_).',
    usernameLabel: 'Nombre de usuario',
    usernameSubmit: 'Continuar',
    usernameTaken: 'Ese nombre de usuario ya está en uso.',
    usernameErrors: {
      'too-short': 'El nombre debe tener al menos 3 caracteres.',
      'too-long': 'El nombre puede tener hasta 20 caracteres.',
      'invalid-chars': 'Solo letras, números y guion bajo (sin espacios ni tildes).',
    } satisfies Record<UsernameProblem, string>,

    // Password recovery (new)
    forgotPassword: '¿Olvidaste tu contraseña?',
    resetTitle: 'Recuperar contraseña',
    resetIntro:
      'Escribí tu correo y te enviamos un enlace para elegir una contraseña nueva.',
    resetSend: 'Enviar enlace',
    resetSent:
      'Si ese correo tiene una cuenta, te enviamos un enlace. Revisá también la carpeta de spam.',
    resetLinkInvalid: 'El enlace venció o ya se usó. Pedí uno nuevo.',
    backToLogin: 'Volver a iniciar sesión',
    newPasswordTitle: 'Elegí una contraseña nueva',
    newPasswordSubmit: 'Guardar contraseña',

    errors: {
      generic: 'Algo salió mal. Intentá de nuevo.',
      offline: 'No hay conexión a internet. Esta acción la necesita.',
      invalidCredentials: 'Correo o contraseña incorrectos.',
      emailNotConfirmed: 'Todavía no confirmaste tu correo. Revisá tu bandeja de entrada.',
      weakPassword: 'La contraseña es demasiado débil.',
      userExists: 'Ya existe una cuenta con ese correo.',
      invalidEmail: 'El correo no es válido.',
      rateLimit: 'Demasiados intentos. Esperá un rato y probá de nuevo.',
      samePassword: 'La contraseña nueva debe ser distinta de la anterior.', // new
    },
  },
  sync: {
    synced: 'Sincronizado',
    syncing: 'Sincronizando...',
    offline: 'Sin conexión',
    error: 'No se pudo sincronizar',
    retry: 'Reintentar',
    pending: (count: number) =>
      count === 1 ? '1 cambio pendiente' : `${count} cambios pendientes`,
    confirmLogout: (count: number) =>
      `Hay ${count} cambios que todavía no se subieron y se perderían al salir. ¿Salir de todos modos?`,
  },
}


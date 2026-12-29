# WhatsApp Business · textos listos para copiar

Número de WhatsApp Business: **+51 902 165 829**. Se usa como canal de entrada y también como salida al confirmar: la pantalla «Cita exitosa» tiene el botón **«Listo · Enviar por WhatsApp»**, que abre el chat con el mensaje y el código de la cita ya escritos para que el cliente solo pulse enviar.

> La web ya está publicada en **https://the-beta-flow.vercel.app/**. Usa ese enlace en las respuestas rápidas de WhatsApp; `http://localhost:4173` solo funciona en la computadora local, no en el celular del cliente.

## Mensajes automáticos de la app (gratis)

En la app de WhatsApp Business solo estos dos mensajes se envían solos:

- **Mensaje de bienvenida**: se envía automáticamente en chats nuevos o después de 14 días sin conversación.
- **Mensaje de ausencia**: se envía automáticamente cuando el cliente escribe fuera del horario de atención que configures.

Las **respuestas rápidas** (`/agendar`, `/precios`, `/ubicacion`) son manuales: tú las envías escribiendo el atajo. La app gratuita no responde automáticamente a «1», «2» o «3»; por eso el mensaje de bienvenida ya incluye los enlaces directos para reservar, ver precios y ubicación sin esperar respuesta.

## Mensaje de bienvenida

```
¡Hola! 👋 Bienvenido a The Beta Flow Barber Shop.

Agenda tu cita en línea aquí 👉 https://the-beta-flow.vercel.app/
Elige barbero, servicio, día y hora. Al terminar verás «Cita exitosa».

Servicios y precios 👉 https://the-beta-flow.vercel.app/#tarifario
Ubicación y horario 👉 https://the-beta-flow.vercel.app/#contacto
```

## Respuestas rápidas

### /agendar

```
¡Genial! Agenda tu cita aquí 👉 https://the-beta-flow.vercel.app/
Elige barbero, servicio, día y hora. Al terminar verás tu resumen y «Cita exitosa».
```

> El enlace abre la página de inicio; el cliente entra a la reserva recién cuando toca **«Agendar cita»**. Los enlaces antiguos con `?agendar=1` también abren el inicio (ya no abren la reserva automáticamente). Si quieres preseleccionar un barbero en el inicio puedes usar `?barber=mateo`, `?barber=thiago`, `?barber=bruno`, `?barber=diego` o `?barber=luca`, sin abrir el modal.

### /precios

```
Revisa nuestros servicios, tiempos y precios aquí 👉 https://the-beta-flow.vercel.app/#tarifario

Toca un servicio para agendar directo con el barbero que elijas.
```

### /ubicacion

```
Estamos en Miraflores, Lima, Perú.
Horario: lunes a sábado, desde las 9:00 a. m. (cada barbero tiene su propia agenda).
Agenda en línea: https://the-beta-flow.vercel.app
```

### /miscitas

```
Puedes revisar tus citas cuando quieras aquí 👉 https://the-beta-flow.vercel.app/
Toca el botón «Mis citas» (arriba) e ingresa tu DNI o el código de tu cita.
```

### /agendado (para cuando el cliente ya reservó en la web y te envía su código)

```
¡Listo! Gracias por agendar en The Beta Flow. Te esperamos en tu horario. Llega 5 minutos antes y si necesitas reprogramar, escríbenos por aquí.
```

## Mensaje de ausencia

```
Gracias por escribir a The Beta Flow. En este momento estamos en la silla y te responderemos apenas terminemos.
Mientras tanto, puedes agendar tu cita aquí 👉 https://the-beta-flow.vercel.app/
```

## Dónde configurarlo en la app WhatsApp Business

- **Android:** menú ⋮ → Configuración de la empresa / Herramientas para empresas.
- **iPhone:** Configuración ⚙️ → Herramientas para empresas.

Completa primero el perfil de negocio para que aparezcan las opciones. El mensaje de bienvenida se envía solo en chats nuevos o después de 14 días sin conversación; pruébalo escribiendo desde otro número.

## Flujo completo

1. El cliente escribe a WhatsApp y recibe el mensaje de bienvenida con el enlace directo para agendar y las opciones de servicios/ubicación.
2. Si elige agendar, se envía la respuesta rápida `/agendar` con el enlace `https://the-beta-flow.vercel.app/`.
3. El enlace abre la página de inicio; el cliente pulsa **«Agendar cita»** y completa la reserva (barbero → servicio → día y hora → celular y DNI).
4. Al confirmar, la web muestra **«Cita exitosa»** con el resumen completo (código, barbero, servicio, día, hora y precio), copia el código automáticamente y muestra el botón **«Listo · Enviar por WhatsApp»**.
5. Al pulsar **«Listo · Enviar por WhatsApp»** se abre el chat con el mensaje y el código de la cita ya escritos; el cliente solo pulsa enviar. Así tú recibes el código para tener constancia en WhatsApp.
6. Un mismo DNI no puede reservar otra cita mientras la cita confirmada actual no haya terminado; cuando vence, puede volver a reservar. Los cupos de hoy anteriores a la hora real ya no se muestran.

> Las citas ya se guardan en Supabase y se pueden ver en el panel privado `/agenda.html` (con usuario y contraseña de administrador). El horario reservado queda bloqueado para todos los clientes; desde el portal **Mis citas** el cliente puede cancelar su cita confirmada (si aún no inicia) y el cupo se libera automáticamente. Desde el panel puedes cancelar o reactivar citas y editar barberos, horarios, fotos, servicios, precios y descansos.

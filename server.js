import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

const KIE_API_KEY = process.env.KIE_API_KEY;
const KIE_BASE = 'https://api.kie.ai/api/v1';

// ── Video history database (Postgres) ────────────────────────────────
const DATABASE_URL = process.env.DATABASE_URL;
const pool = DATABASE_URL ? new pg.Pool({ connectionString: DATABASE_URL }) : null;

if (pool) {
  pool.on('error', (err) => console.error('Postgres pool error:', err));
} else {
  console.warn('DATABASE_URL not set — video history will be disabled');
}

async function initDb() {
  if (!pool) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS videos (
        id SERIAL PRIMARY KEY,
        task_id TEXT UNIQUE NOT NULL,
        style TEXT,
        video_url TEXT,
        image_urls JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
    console.log('Video history table ready');
  } catch (err) {
    console.error('Failed to initialize video history table:', err);
  }
}
initDb();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Upload image to kie.ai via multipart stream upload
async function uploadImageToKie(file) {
  const ext = (file.mimetype.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
  const fileName = `${crypto.randomUUID()}.${ext}`;

  const form = new FormData();
  form.append('file', new Blob([file.buffer], { type: file.mimetype }), fileName);
  form.append('uploadPath', 'images');
  form.append('fileName', fileName);

  const res = await fetch('https://kieai.redpandaai.co/api/file-stream-upload', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${KIE_API_KEY}` },
    body: form,
  });

  const text = await res.text();
  console.log('kie.ai upload status:', res.status, 'body:', text);

  let data;
  try { data = JSON.parse(text); } catch { throw new Error('kie.ai upload non-JSON: ' + text); }

  if (!res.ok || !data.success) throw new Error(data.msg || `kie.ai upload failed ${res.status}`);

  const url = data.data?.fileUrl || data.data?.downloadUrl || data.data?.url || data.data?.file_url;
  if (!url) throw new Error('No URL in kie.ai upload response: ' + JSON.stringify(data.data));
  return url;
}

// Build prompt with image references
function buildPrompt(style, customPrompt, imageCount) {
  const imageRefs = Array.from({ length: imageCount }, (_, i) => `[Image${i + 1}]`).join(', ');
  const characterLine = imageCount === 1
    ? `Create a video using the character from [Image1]. `
    : `Create a video using the characters from ${imageRefs}. `;

  const stylePrompts = {
    cinematic: `${characterLine}Cinematic style: atmospheric lighting, slow sweeping camera movement, film grain, dramatic shadows, highly cinematic look.`,
    anime: `${characterLine}Anime style: vibrant colors, expressive movement, Japanese animation aesthetic, bold outlines, fluid motion.`,
    fantasy: `${characterLine}Fantasy style: magical atmosphere, glowing light effects, enchanted forest or castle setting, ethereal and dreamlike movement.`,
    scifi: `${characterLine}Sci-fi style: neon lighting, holographic elements, futuristic city backdrop, metallic reflections, tech aesthetic.`,
    action: `${characterLine}Action style: dynamic movement, high energy camera work, cinematic intensity, fast-paced motion.`,
    portrait: `${characterLine}Portrait style: professional studio lighting, clean neutral background, subtle natural movement, sharp detail.`,
    documentary: `${characterLine}Documentary style: soft natural lighting, realistic movement, observational camera, earthy tones.`,
    olimpiadas: `[BROADCAST SETUP] Live TV sports broadcast signal, 1080i HD resolution, 50fps. Shot on professional ENG stadium cameras. Standard TV color balance with natural daylight. No color grading, no cinematic filters, no artificial post-processing. Real-world stadium acoustics and ambient light. Audio Style: Immersive spatial sound design. Loud stadium atmosphere, crowd roar, metallic clink of the hammer chain, stadium announcer muffled in the background, wind noise on the microphone. [TIMELINE SECOND BY SECOND] 0-4s: [Medium-wide broadcast shot] [Image1] Swedish male athlete with long blonde hair and beard (viking-like) spinning rapidly in the hammer throw circle. Authentic Olympic uniform. Real-life physics and momentum. 4-7s: [Broadcast tracking shot] The athlete releases the giant hammer. The camera pans fast to follow the arc of the heavy metal ball flying through the air against the stadium sky. Realistic high-speed physics. 7-12s: [Wide stadium view] The hammer heads towards the lower stands at high speed. A person [Image2] in the front row reaches out and catches the giant hammer firmly with both hands. No slow motion, real-time broadcast speed. 12-15s: [Reaction shot] The surrounding crowd jumps up and applauds. The woman holds the hammer, looking at the camera. Authentic live TV cut to the crowd's genuine reaction. [QUALITY BOOSTERS] Photorealistic live footage, 1:1 sports broadcast physics, authentic Olympic stadium environment, sharp details on clothing and skin, natural motion blur from high-speed movement, stable facial features throughout the clip.`,
    dancecrazy: `[CINEMATIC SETUP]\nFilm stock: 1970s gritty Italian cinema style, 35mm film stock with heavy grain and high contrast.\nCamera: Handheld shaky camera, authentic documentary-style cinematography with sudden, sharp zooms.\nColor Grade: Warm vintage palette with heavy saturation and teal-orange disco lighting.\nAtmosphere: Dense volumetric smoke and lens flares from rotating disco balls.\n\n[CHARACTER]\n[Image1] is the main character; maintain the exact face, moustache, heart-shaped sunglasses, black floral shirt, and gold necklaces throughout the clip.\n\n[TIMELINE SECOND BY SECOND]\n0–3s: [Medium shot] [Image1] starts aggressive, frantic headbanging in the middle of a crowded dance floor. The handheld camera shakes violently to match the rhythm of the music.\n3–7s: [Tracking shot] Following [Image1] as he moves toward a woman dancing nearby. He headbangs directly in her face; she remains completely indifferent, looking past him with a bored expression.\n7–11s: [Fast Zoom] Sudden zoom onto [Image1]'s face as he approaches another group of women. He continues the intense headbanging motion while they ignore him entirely, turning their backs to talk to each other.\n11–15s: [Wide shot] [Image1] is centered in a wide shot of the chaotic disco, headbanging alone while the crowd flows around him like he is invisible. Realistic sweat and hair physics flying off the subject.\n\n[STYLE & QUALITY BOOSTERS] Photorealistic 8K, movie-level realistic facial features, no deformation, stable throughout, authentic vintage 70s textures, high dynamic range.`,
    costamedical: `A high-octane, cinematic TV trailer for a medical drama titled \"COSTA MEDICAL.\" The visual style is sleek and high-contrast with cool blue and sterile white tones, featuring rapid shaky-cam movements and lens flares. Starring [Image1] as the brilliant, sharp-eyed Dr. Seus and [Image2] as the fast-talking, authoritative Nurse Candush. Scenes include high-speed gurney pushes through double doors, flickering fluorescent lights, and intense close-ups of medical procedures. The atmosphere is breathless and high-stakes. 4K, realistic textures, dramatic orchestral hybrid score with a rhythmic heartbeat pulse.\n\n(0–3s) Overhead drone shot of a coastal city hospital at night. A medevac helicopter lands. Text overlay: THIS FALL. Sound of rhythmic heart monitor beeping fast. VO Announcer: \"THIS FALL.\"\n\n(3–6s) Dr. Seus ([Image1]) snaps on surgical gloves in slow motion. He looks into the camera with intense focus and says: \"I don't care what the labs say. This isn't just a syncope episode.\"\n\n(6–8s) Nurse Candush ([Image2]) sprints alongside a gurney, holding an IV bag aloft. She says: \"He's tachycardic and dropping! GCS is an eight and falling fast!\"\n\n(8–11s) The ER bay is chaotic. Dr. Seus and Nurse Candush lean over a patient. Defibrillator paddles are charged. Dr. Seus says: \"He's in V-fib! Charge to 200. Candush, push 1mg of Epi and prep for a thoracotomy!\"\n\n(11–15s) Candush grabs Seus's arm. A moment of silent, heavy eye contact amidst the noise. She says: \"If we open him up now, he'll bleed out before the bypass is ready.\"`,
    timefreeze: `Use [Image1] as the main character, keeping facial features and body proportions consistent throughout. Cinematic time-freeze short film, 15 seconds, ultra-realistic, shot on Arri Alexa Mini, 35mm lens, moody sports bar interior lighting with neon accents, volumetric haze, dynamic hard shadows, shallow depth of field.\n\n[0:00–0:03] A packed, dimly lit sports bar, time flowing normally. Steadicam frontal medium shot tracking the character walking confidently through absolute chaos. On the blurred TVs in the background, the Yankees have just clinched the World Series. The crowd is erupting in pure euphoria. As the character walks, they raise their right hand and snap.\n\n[0:03–0:06] At the snap, a subtle spherical shockwave bursts from their fingertips with air distortion and light refraction, expanding outward. Everything freezes mid-explosion. Thick arcs of golden beer suspend in the air, with individual glistening droplets visible. Popcorn kernels float motionless. People are frozen mid-cheer and mid-air in leaping embraces. Volumetric neon light catches the suspended dust and liquid. Absolute silence.\n\n[0:06–0:09] Only the character moves. Footsteps echo slightly. The camera moves backward as they walk through the frozen celebration, observing calmly with a knowing smile. They casually duck under an arc of frozen, splashing beer. They notice a cluster of floating popcorn, reach out, and pluck a single kernel from the air.\n\n[0:09–0:11] The character stops in front of a frozen man wearing a Yankees jersey, his face locked in an ecstatic, tearful scream, arms raised for a high-five. The character tilts their head, gently adjusts the brim of the frozen man's Yankees cap, nods slightly, and softly says: \"Perfect.\"\n\n[0:11–0:15] They turn, toss the popcorn kernel into their mouth, and crunch it. They face the camera, smirk, and snap again. A stronger reverse shockwave restores motion. The beer completes its splash, the cheering roar instantly returns, and fans land their jumps. The character walks away as the camera pushes through the wildly celebrating crowd. Fade to black.\n\nSound: deafening bar roar/celebration → snap → deep shockwave/bass drop → absolute silence → footsteps → sharp popcorn crunch → \"Perfect\" → snap → reverse shockwave → deafening celebration returns.`,
    motorizado: `\"FOOD DELIVERY RUSH\" VERSION FORMAT: 15 seconds / 145 BPM / 15 beat-synced shots SUBJECT: [Image1] 📍 ENVIRONMENT: Bedroom → street → traffic → restaurant → customer doorstep 🎭 MOOD ARC: Chill → urgency → time pressure → fast execution → small relief ⚡ SHOT LIST (Beat-synced) 1. Lying relaxed, scrolling phone 2. Order notification pops up (Uber Eats/Zomato style) 3. Instant focus shift 4. \"Accept Order\" tap 5. Grabs keys + helmet in one motion 6. Rushes out the door 7. Bike/car ignition start 8. Speeding into traffic 9. Weaving through vehicles (fast cuts) 10. Arrives at restaurant, slight wait frustration 11. Food handed over (quick exchange) 12. Checks navigation, timer running 13. Fast delivery ride (tight, dynamic shots) 14. Doorstep handoff to customer 15. Phone screen: \"Delivery Complete\" → small satisfied exhale`,
    famoso: `Main Character: [Image1] — calm, controlled presence, subtle confident smile. Face identity must remain perfectly consistent across all frames. Outfit exactly as in reference image. Location: a high-profile public event in New York City. Lighting: nighttime, illuminated by street lights, mixed reflections on polished surfaces, soft but realistic shadows, slight atmospheric haze for depth. Scene Flow — 0–3s: Camera starts from inside a dense crowd behind barricades. Handheld, slightly unstable. View partially blocked by people in front. Multiple phones raised, some screens visible recording. Crowd energy is loud, chaotic, restless. 3–6s: Camera lifts slightly above shoulder level, still handheld. Focus shifts naturally between heads and waving hands. [Image1] exits a fancy hotel in New York City. Occasional bright flashes from media cameras. Anticipation rises as crowd leans forward. 6–10s: Security personnel step in, pushing the crowd back slightly. Camera reacts with natural shake. Through shifting gaps, [Image1] appears in the distance — initially soft and partially obscured, gradually becoming clearer while walking forward with a small escort team. [Image1] walks up to a fan and signs a printed photo she is holding. 10–13s: Subtle handheld push-in with natural movement. [Image1] is now clearly visible, walking confidently at center frame. Path is being cleared. Raises one hand and gives a calm, controlled wave with a slight smile. Camera struggles slightly to keep framing due to crowd movement. 13–15s: Camera shifts and tilts trying to follow. A luxury convoy becomes partially visible featuring three large premium SUVs. A security member opens the back door of the Suburban in the middle. [Image1] enters quickly and rolls the window down. Vehicles begin moving forward as [Image1] waves to the crowd. Camera lifts slightly as people jump and try to capture the moment. Cinematic, photorealistic, 4K.`,
    melodrama: `Drama corto moderno de 15 segundos, escena en una lujosa oficina de un CEO, tonos de color fríos y sensación de alta gama. [Image1] es la chica con vestido blanco. [Image2] es el joven ejecutivo con traje a medida. 0-3 segundos: Plano medio. [Image2] se sienta en una silla ejecutiva de cuero; su rostro es frío y sus ojos indiferentes. [Image1] está frente a él, con los ojos rojos y llenos de lágrimas. El hombre dice: \"Te di una oportunidad\", con voz baja y gélida. 4-8 segundos: La voz de [Image1] tiembla: \"¿Qué oportunidad me diste? ¡Nunca confiaste en mí desde el principio!\". Ella se da la vuelta para irse, pero [Image2] de repente se levanta y la agarra de la muñeca. La cámara sigue su forcejeo, obligando a la chica a volverse. Están extremadamente cerca, sus alientos se mezclan. Un destello de duda cruza los ojos de la chica, reemplazado rápidamente por la terquedad. 9-12 segundos: [Image2] mira fijamente a los ojos de [Image1], con voz baja: \"Entonces, ¿todavía te vas a ir?\". La chica se muerde el labio: \"Ir... ¿adónde más puedo ir?\". Ella se suelta cruelmente de su mano y corre. El hombre intenta alcanzarla pero solo atrapa el aire; su mano queda congelada en el vacío. 13-15 segundos: La cámara sigue a [Image1] mientras sale corriendo de la oficina. Se limpia las lágrimas frente al ascensor, pero no dejan de brotar. Mientras las puertas se cierran lentamente, ella se agacha, esconde la cara entre los brazos y solloza. El encuadre final es un primer plano de los números del ascensor bajando desde el 15, acompañado de una música de piano melancólica.`,
    mixologo: `SUBJECTS: [Image1] is the mixologist. Wears a fitted black vest over rolled-sleeve white shirt, leather apron, silver watch. Hands are large with long precise fingers. Movements follow bartending flair mechanics: catch → spin → pour → lock. Every bottle interaction has rotational momentum and gravity awareness. ENVIRONMENT: Upscale speakeasy bar. Dark walnut bar top, brass rail, backlit amber bottle wall. Three crystal coupe glasses in a tight triangle on the bar surface. Ice bucket, citrus tray, and a lit match in a small dish. Low warm key light from above, dramatic shadows, amber reflections on every glass surface. MOOD: Controlled aggression, showmanship treated as combat, cocktail as weapon assembly. TIMELINE: 0:00–0:02: Extreme close-up at bar surface level. [Image1]'s hands slam down on two bottles simultaneously, fingers wrapping around the necks. Lifts both in a clean vertical pull, spins them 360 outward using wrist rotation, and catches both inverted. Liquid begins pouring from each bottle into two of the three glasses in precise, crossing streams that nearly touch mid-air but never collide. 0:02–0:04: Cut to medium shot, low angle. Kicks a lime from the cutting board upward with the edge of their palm, catches it with the same hand, and crushes it one-handed over the third glass. Juice sprays through their fingers in controlled streams. Drops the spent lime behind without looking, reaches for the ice — picks up a single large cube between two fingers and places it in the glass with surgical precision, no splash. 0:04–0:07: Handheld tracking, following the hands. Grabs a shaker tin, fills it in one pour from the third glass, seals it with a palm strike, and shakes. The shake rhythm is aggressive — four hard vertical pumps, then a lateral whip, the liquid audibly slamming inside the tin. Unseals with a downward elbow strike on the counter edge, the cap popping clean. Strains into the glass in one unbroken pour, the liquid catching backlight, golden and clear. 0:07–0:10: Slight push-in. Picks up a small torch, ignites it with a flick. Holds a long orange peel over the first glass, presses the oil toward the flame — a burst of fire erupts across the surface of the cocktail, blue and orange flame dancing on the liquid for two full seconds. Drops the peel as a garnish. The flame extinguishes itself. Smoke curls. 0:10–0:12: Cut to profile shot. Picks up all three finished glasses simultaneously — two in the left hand stacked between fingers, one in the right. Pivots 180 degrees and places each glass on the bar in front of three empty seats with three distinct taps: light, lighter, lightest. Each glass lands without a single drop displaced. Perfect spacing. 0:12–0:15: Push-in to close-up. Lights the match from the dish. Holds it between two fingers over the center cocktail. Drops it in. The surface ignites in a low blue flame. Leans back, folds arms, and looks directly at camera. One eyebrow raised. The flame reflects in their eyes. Steam and smoke rise between their face and the lens, softening the image. Hold. Speakeasy bar, cocktail flair, fire and liquid, brass and amber, photorealistic, 4K.`,
    escape: `A hyper-real cinematic action-thriller sequence set in a dense tropical forest with humid air, thick vegetation, and muddy terrain. Lighting is harsh daylight breaking through tree canopies. Sound includes heavy breathing, distant gunfire, insects, and splashing water. [Image1] is the main character — a person whose clothes are wet and dirty, running at full speed, sweating, slightly injured, panic visible on their face. Shot 1 (0–2s): High-speed tracking shot as they sprint through the forest, branches hitting them. Loud gunfire erupts behind them, bullets striking trees and mud just inches away. Camera shakes with their movement, creating urgency. Shot 2 (2–5s): They suddenly break out of the trees and stop at the edge of a swamp. In front of them: around ten to twelve massive crocodiles, unusually large, still and silent, partially submerged in murky green water. The scale feels unnatural. The person looks trapped. Shot 3 (5–7s): Close on their wrist. They raise it, press a small hidden device — three quick beeps. One crocodile's back subtly splits open along mechanical seams. Its outer skin lifts like panels, revealing a hollow interior. Shot 4 (7–12s): Without hesitation, they run straight into the swamp, splashing through water among the crocodiles. They remain motionless. They reach the opened crocodile, climb inside quickly, and the shell closes seamlessly, restoring its natural appearance. Shot 5 (12–15s): Armed soldiers burst into frame at the swamp edge, scanning the area. They see only crocodiles. Cut inside: a tight, dim cockpit within the crocodile — metal surfaces, minimal controls, the person sits breathing heavily. Outside audio (muffled): \"Puro lagarto. No está aquí.\" Hold for a beat. Cut to black.`,
    doctor: `Video cinematográfico de 15 segundos ambientado en una calle concurrida con un estilo visual dramático. Del segundo 0 al 4, la cámara muestra a la persona (el hombre de la [Image1] vistiendo con ropa atlética) gritando con desesperación hacia la multitud: '¿Hay algún doctor?', mientras se escucha el sonido ambiente de tráfico intenso, bocinas y pasos rápidos sobre la acera. Del segundo 4 al 8, el doctor (el hombre de la [Image2] con un saco gris completo) aparece en pantalla con una calma absoluta, se detiene y responde con voz profunda: 'Sí, yo', provocando que el ruido de la ciudad se amortigüe ligeramente para centrar la atención en él. Entre el segundo 8 y el 11, la persona pregunta ansiosa: '¿Cuál es su especialidad?', a lo que el doctor, ajustándose el saco con elegancia, responde con frialdad: 'Doctor en Matemáticas', acompañado por el sonido sutil de un sintetizador que genera una nota de tensión. Finalmente, del segundo 11 al 15, la persona señala hacia el suelo con angustia diciendo: 'Muy bien, doctor. Pues mire, que mi amigo se muere', y el doctor simplemente lo mira, se encoge de hombros y remata con indiferencia: 'Uno menos', cerrando el video con el sonido seco de un cronómetro deteniéndose y un fundido a negro inmediato.`,
    tarde: `Video cinematográfico de 15 segundos grabado en una oficina de lujo con grandes ventanales de suelo al techo que muestran una vista espectacular del downtown y el mar azul de fondo. Del segundo 0 al 4, la escena muestra al jefe (el hombre de la [Image2] vistiendo un saco beige completo) sentado tras su escritorio de cristal, diciendo con autoridad: 'A ver, Martínez, es la quinta vez esta semana que llega tarde, ¿se puede saber qué le pasa?', mientras se escucha el tictac de un reloj de diseño y el suave murmullo del aire acondicionado. Del segundo 4 al 8, la cámara enfoca a Martínez (el hombre de la [Image1] con pantalón oscuro, camisa de cuadritos y corbata de rayas), quien responde con timidez: 'Lo siento mucho, jefe, es que esta noche he soñado que estaba en la final del Mundial de Fútbol', acompañado de un efecto de sonido de eco onírico y el clamor lejano de una afición. Entre el segundo 8 y el 11, el jefe se reclina en su silla de cuero mirando hacia el horizonte del downtown y pregunta con sarcasmo: '¿Y eso le parece una excusa?', escuchándose el crujido del cuero y el golpe seco de un bolígrafo sobre la mesa. Finalmente, del segundo 11 al 15, Martínez se acerca un poco al escritorio y remata el chiste diciendo: 'Bueno, es que iban empatados y han tenido que hacer prórrogas y penaltis...', cerrando la secuencia con el sonido potente de un silbato de árbitro y el rugido de un estadio lleno celebrando un gol antes de que la pantalla se vaya a negro.`,
    chiste1: `Crea un video de chiste de 15 segundos usando los personajes de [Image1] y [Image2] en un bar. [Image1] es el borracho, vestido con un saco gris, la corbata casi suelta y parte de la camisa por fuera. [Image2] es el bartender, vestido con uniforme de bartender. Sigue este guión exacto:\n00:00-00:05 El personaje de [Image1] entra tambaleándose al bar y pide una copa con un gesto torpe. El personaje de [Image2], el bartender, lo frena en seco y dice: \"Lo siento, señor, ya está muy borracho, no puedo servirle\". [Image1] se levanta y sale por la puerta.\n00:05-00:08 Tras un corte rápido, [Image1] reaparece por la misma puerta y se sienta de nuevo. [Image2], ya irritado, le señala la salida con firmeza: \"¡Le he dicho que se vaya! ¡No voy a servirle!\". [Image1] se levanta y sale por la puerta tambaleándose.\n00:08-00:12 Tras otro corte, [Image1] cruza la puerta con la mirada perdida. [Image2] explota golpeando la barra y gritando: \"¡ES LA TERCERA VEZ QUE SE LO DIGO, NO LE VOY A SERVIR!\".\n00:12-00:15 La cámara se acerca al rostro de [Image1], quien mira a [Image2] con una confusión total y balbucea el remate con voz de borracho y cara de frustración: \"¿Chucha!!!... pero ¿en cuántos bares trabajas tú?\".\nTiming cómico, actuación exagerada de borracho, iluminación cálida de bar, cortes cinematográficos.`,
    ride: `Cinematic, photorealistic street scene, shot on 35mm lens, 4k resolution, natural daylight.\nA man ([Image1]) and an attractive woman walk side-by-side along a bustling downtown sidewalk. A sleek modern car smoothly pulls up to the curb next to them. The driver ([Image2]) rolls down the window and leans over to speak: \"Hey, do you want a ride?\"\nThe camera cuts to a tight close-up of the woman smiling politely as she says, \"No thanks.\" She casually turns her head to look at the man, but the space beside her is completely empty—he has vanished into thin air. Her expression shifts to confusion as she quickly whips her head back toward the car.\nCut to an interior side-angle shot of the car: the man ([Image1]) is instantly seated in the passenger seat next to the driver ([Image2]), flashing a wide, mischievous grin. The car aggressively accelerates, tires screeching slightly as it speeds away down the street.\nFinal close-up of the woman standing alone on the sidewalk, wide-eyed in utter disbelief and comedic shock, jaw slightly dropped. Natural city ambient lighting, depth of field, high-speed motion blur on the departing car.`,
  };

  // these styles have their own full prompts — skip the characterLine prefix
  const selfContained = ['chiste1', 'tarde', 'doctor', 'motorizado', 'timefreeze', 'costamedical', 'dancecrazy', 'olimpiadas', 'escape', 'mixologo', 'melodrama', 'famoso', 'ride'];
  const base = selfContained.includes(style)
    ? stylePrompts[style]
    : (stylePrompts[style] || stylePrompts.cinematic);
  return customPrompt ? `${base} ${customPrompt}` : base;
}

function kieHeaders() {
  return {
    'Authorization': `Bearer ${KIE_API_KEY}`,
    'Content-Type': 'application/json',
  };
}

// POST /api/generate — create kie.ai task
app.post('/api/generate', upload.array('images', 5), async (req, res) => {
  try {
    const { style } = req.body;
    const aspect_ratio = '9:16';
    const duration = 15;
    const files = req.files || [];

    if (!style) return res.status(400).json({ error: 'Style is required' });
    if (files.length === 0) return res.status(400).json({ error: 'At least one image is required' });

    // Upload images directly to kie.ai so they can access them reliably
    const imageUrls = await Promise.all(files.map(f => uploadImageToKie(f)));
    console.log('Image URLs sent to kie.ai:', imageUrls);

    const promptText = buildPrompt(style, null, files.length);

    const body = {
      model: 'bytedance/seedance-2-fast',
      input: {
        prompt: promptText,
        reference_image_urls: imageUrls,
        aspect_ratio,
        duration,
        resolution: '480p',
        generate_audio: true,
        web_search: false,
        nsfw_checker: false,
      },
    };

    const response = await fetch(`${KIE_BASE}/jobs/createTask`, {
      method: 'POST',
      headers: kieHeaders(),
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok || data.code !== 200) {
      throw new Error(data.msg || `kie.ai error ${response.status}`);
    }

    // Record the task right away so it shows up in history once it completes
    if (pool) {
      pool.query(
        `INSERT INTO videos (task_id, style, image_urls) VALUES ($1, $2, $3)
         ON CONFLICT (task_id) DO NOTHING`,
        [data.data.taskId, style, JSON.stringify(imageUrls)]
      ).catch(err => console.error('Failed to record video task:', err));
    }

    res.json({ taskId: data.data.taskId, status: 'waiting' });
  } catch (err) {
    console.error('Generate error:', err);
    res.status(500).json({ error: err.message || 'Generation failed' });
  }
});

// GET /api/status/:taskId — poll kie.ai task
app.get('/api/status/:taskId', async (req, res) => {
  try {
    const response = await fetch(
      `${KIE_BASE}/jobs/recordInfo?taskId=${encodeURIComponent(req.params.taskId)}`,
      { headers: kieHeaders() }
    );

    const data = await response.json();
    if (!response.ok || data.code !== 200) {
      throw new Error(data.msg || `kie.ai error ${response.status}`);
    }

    const task = data.data;

    // Parse resultJson to extract video URL
    let output = null;
    if (task.resultJson) {
      try {
        const parsed = JSON.parse(task.resultJson);
        const urls = parsed.resultUrls || parsed.resultUrl || [];
        output = Array.isArray(urls) ? urls[0] : urls;
      } catch (_) {}
    }

    // Normalize state to match frontend expectations
    const stateMap = { waiting: 'starting', queuing: 'starting', generating: 'processing', success: 'succeeded', fail: 'failed' };
    const status = stateMap[task.state] || task.state;

    // Once a video finishes, save its URL so it shows up in history
    if (pool && status === 'succeeded' && output) {
      pool.query(
        `UPDATE videos SET video_url = $1 WHERE task_id = $2 AND video_url IS NULL`,
        [output, req.params.taskId]
      ).catch(err => console.error('Failed to save video URL:', err));
    }

    res.json({
      id: task.taskId,
      status,
      output,
      error: task.failMsg || null,
      progress: task.progress || 0,
    });
  } catch (err) {
    console.error('Status error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/history — list previously generated videos
app.get('/api/history', async (req, res) => {
  if (!pool) return res.json({ videos: [] });
  try {
    const result = await pool.query(
      `SELECT task_id, style, video_url, image_urls, created_at
       FROM videos
       WHERE video_url IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 60`
    );
    res.json({
      videos: result.rows.map(r => ({
        taskId: r.task_id,
        style: r.style,
        videoUrl: r.video_url,
        imageUrls: r.image_urls,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    console.error('History fetch error:', err);
    res.status(500).json({ error: 'Failed to load history' });
  }
});

// Serve index for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Seedance Video Generator running on http://localhost:${PORT}`);
});


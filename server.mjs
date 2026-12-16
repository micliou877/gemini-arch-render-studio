import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3456);
const HOST = '127.0.0.1';
const OUTPUT_DIR = path.join(__dirname, 'outputs');
const MAX_BODY_BYTES = 60 * 1024 * 1024; // 60 MB

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const STYLE_PRESETS = {
  modern_daylight: {
    name: '現代寫實建築攝影（晴朗日光）',
    prompt:
      'Photorealistic architectural photography in crisp natural morning daylight. Clear blue sky with subtle soft clouds, realistic concrete, architectural glass with subtle sky reflections, brushed metal and natural stone textures, realistic ambient occlusion, soft cast shadows matching the model lighting, shot on tilt-shift architectural lens, ArchDaily quality, ultra sharp.'
  },
  twilight_bluehour: {
    name: '黃昏藍調（夕陽與室內暖光）',
    prompt:
      'Photorealistic architectural photography at twilight blue hour. Deep cobalt dusk sky with a warm sunset glow near the horizon, warm 3000K interior lighting glowing softly through the windows and glass facades, subtle architectural exterior accent lighting, realistic glass reflections, rich atmospheric depth, luxury architectural visualization.'
  },
  soft_overcast_jp: {
    name: '日系柔和陰天（極簡建築雜誌）',
    prompt:
      'Japanese minimalist architectural photography (Shinkenchiku style) under soft diffused overcast daylight. Even gentle shadows, low-contrast refined tonal balance, authentic fair-faced concrete, muted warm wood accents, clean subtle greenery, calm serene atmosphere, natural true-to-life colors.'
  },
  taiwan_street_real: {
    name: '台灣在地寫實（立面/增建模擬）',
    prompt:
      'Photorealistic daytime architectural photo in Taiwan urban/suburban context. Authentic realistic building materials common in Taiwan such as washed pebble finish (抿石子), architectural ceramic tiles, dark gray powder-coated aluminum louvers/frames, clear or low-e laminated architectural glass with subtle reflections, natural subtropical daylight, realistic asphalt/pavement and understated local greenery, clean and neat presentation suitable for permit review and client briefing.'
  },
  watercolor_arch: {
    name: '建築水彩手繪（提案概念圖）',
    prompt:
      'Refined architectural watercolor and fine ink pen illustration. Crisp hand-drawn architectural linework preserved along all structural edges, translucent layered watercolor washes for sky, shadows, foliage, and facade materials, light textured watercolor paper grain, warm artistic presentation rendering.'
  },
  marker_sketch: {
    name: '建築馬克筆 / 透視手繪稿',
    prompt:
      'Professional architect hand-drawn perspective rendering using Copic alcohol markers and fine black technical pen on marker paper. Clean crisp structural ink lines, expressive directional marker strokes for glass reflections, shadows, and sky gradients, subtle white gel pen highlights.'
  },
  nordic_interior: {
    name: '現代北歐 / 侘寂室內寫實',
    prompt:
      'Photorealistic interior architectural photography in modern Nordic / Wabi-Sabi style. Soft natural daylight streaming through windows, warm oak wood flooring, matte limewash plaster walls, natural linen and stone textures, realistic indirect cove lighting, calm refined atmosphere, editorial interior magazine photography.'
  },
  commercial_aerial: {
    name: '現代商辦 / 街景',
    prompt:
      'Photorealistic contemporary commercial architecture photography. Sleek curtain wall glass with realistic sky reflections, dark anodized aluminum cladding, clean granite plaza paving, tasteful urban landscaping, crisp natural daylight, architectural magazine quality.'
  },
  int_modern_luxury: {
    name: '現代簡約 / 輕奢室內',
    prompt:
      'Photorealistic modern luxury residential interior photography. Refined gray-veined marble feature wall, warm dark walnut wood veneer cabinetry, subtle brushed titanium metal trims, concealed 3000K warm linear LED cove lighting, soft natural daylight through sheer curtains, ultra-sharp architectural digest quality, realistic global illumination.'
  },
  int_jp_muji: {
    name: '日式無印 / 溫潤木質室內',
    prompt:
      'Photorealistic Japanese Muji-inspired interior photography. Warm natural white oak wood flooring and cabinetry, crisp matte off-white painted walls, tactile natural linen and cotton fabrics, bright soft diffused daylight streaming through windows, clean serene clutter-free spatial atmosphere.'
  },
  int_wabisabi: {
    name: '侘寂風 Wabi-Sabi 室內',
    prompt:
      'Photorealistic Wabi-Sabi minimalist interior photography. Hand-troweled matte limewash / microcement textured walls and seamless floor, organic muted earthy beige and greige tones, natural raw wood accents, soft sculptural shadows from gentle indirect sunlight, calm poetic gallery-like ambiance.'
  },
  int_nordic: {
    name: '現代北歐明亮室內',
    prompt:
      'Photorealistic modern Scandinavian interior photography. Bright airy natural daylight, light oak herringbone wood flooring, clean white and warm gray walls, cozy textured bouclé and wool soft furnishings, subtle indoor potted greenery, crisp editorial interior photography.'
  },
  int_neoclassic: {
    name: '法式輕奢 / 新古典室內',
    prompt:
      'Photorealistic modern French neoclassical interior photography. Elegant refined wall paneling moldings in warm cream white, light marble and herringbone wood flooring, understated brushed brass accents, soft diffused daylight paired with warm ambient chandelier and cove lighting.'
  },
  int_commercial_cafe: {
    name: '商空 / 咖啡廳氛圍',
    prompt:
      'Photorealistic boutique commercial cafe and retail interior photography. Terrazzo and warm timber counter surfaces, textured plaster walls, atmospheric warm 2700K-3000K track spotlights and pendant lighting creating rich focal pools of light, inviting hospitality ambiance.'
  },
  int_office_lobby: {
    name: '現代辦公室 / 接待大廳',
    prompt:
      'Photorealistic contemporary corporate office and reception lobby interior photography. Clean architectural linear lighting, acoustic slatted wood panels, sleek clear glass partitions with dark aluminum frames, matte stone or seamless terrazzo floor, crisp balanced professional daylight.'
  },
  int_hand_sketch: {
    name: '室內手繪概念透視',
    prompt:
      'Refined interior design hand-drawn perspective illustration with crisp fine-liner architectural ink lines, layered watercolor and Copic marker shading for warm wood grain, soft window light, and fabric textures, stylish interior design presentation rendering.'
  },
  physical_scale_model: {
    name: '純白實體建築模型（微縮攝影）',
    prompt:
      'Studio macro photograph of a handcrafted architectural physical scale model made of matte white museum board, basswood accents, and clear frosted acrylic glazing, placed on a clean neutral studio plinth with soft directional studio lighting and subtle realistic depth of field.'
  },
  custom_only: {
    name: '純自訂風格（不套用預設）',
    prompt: ''
  }
};

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('上傳圖片總容量過大（上限 60MB），請縮小解析度後重試。'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(new Error('無效的 JSON 請求內容'));
      }
    });
    req.on('error', reject);
  });
}

function parseDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return {
    mimeType: match[1],
    data: match[2]
  };
}

function buildRenderPrompt({
  domain,
  styleKey,
  customPrompt,
  hasRefImage,
  refInfluence,
  geometryLock,
  isFollowUp,
  editInstruction,
  sourceDimensions
}) {
  const preset = STYLE_PRESETS[styleKey] || STYLE_PRESETS.custom_only;
  const isInterior = domain === 'interior';

  const lockInstructions = isInterior
    ? {
        strict:
          'STRICT PIXEL-ALIGNED INTERIOR GEOMETRY LOCK: Preserve 100% of the exact camera angle, room perspective, ceiling height, ceiling coves, beams, columns, wall partitions, built-in cabinetry dimensions and door divisions, window/door openings, floor boundaries, and exact placement/proportions of all furniture from Image 1. Do NOT move, add, remove, resize, or alter any cabinets, walls, ceilings, or furniture layout.',
        balanced:
          'HIGH INTERIOR GEOMETRY FIDELITY: Faithfully maintain the exact room perspective, ceiling design, beams, cabinetry dimensions, opening positions, and furniture placement from Image 1 while naturally refining realistic material grain, upholstery folds, hardware details, subtle decor styling, and physically accurate lighting.',
        creative:
          'GUIDED INTERIOR VISUALIZATION: Keep the core room architecture, camera angle, perspective, and main furniture layout from Image 1 intact, while freely elevating soft furnishings, lighting layers, material richness, and curated interior styling.'
      }
    : {
        strict:
          'STRICT PIXEL-ALIGNED GEOMETRY LOCK: Preserve 100% of the exact camera angle, perspective vanishing points, lens focal length, composition, framing, building silhouette, floor count, wall edges, window/door openings, columns, railings, roof lines, and proportions from Image 1. Do NOT add, remove, resize, shift, or distort any architectural volume or structural boundary. Only replace raw clay/untextured surfaces with realistic materials, lighting, reflections, and subtle context consistent with the original geometry.',
        balanced:
          'HIGH GEOMETRY FIDELITY: Faithfully maintain the exact camera perspective, composition, framing, proportions, massing, floor heights, and opening placements from Image 1. Keep all primary architectural structure untouched while naturally enhancing fine architectural detailing (window mullions, material joints, realistic glass transparency/reflection, subtle surrounding sky, pavement, and understated vegetation).',
        creative:
          'GUIDED ARCHITECTURAL RENDERING: Keep the main architectural massing, camera angle, perspective, and overall proportions from Image 1 intact, while freely enriching surrounding environment, landscaping, lighting atmosphere, facade depth, and realistic architectural details.'
      };

  const lockText = lockInstructions[geometryLock] || lockInstructions.strict;
  const sections = [];

  if (isFollowUp) {
    sections.push(
      'You are a senior architectural visualization artist refining an existing architectural render.',
      'IMAGE ROLES:',
      '- Image 1 is the ORIGINAL 3D massing/clay model screenshot (the authoritative reference for exact geometry, perspective, proportions, and camera framing).',
      '- Image 2 is the CURRENT rendered version that needs targeted refinement.'
    );
    if (hasRefImage) {
      sections.push(
        '- Image 3 is a STYLE/MATERIAL REFERENCE image only (use its color palette, lighting mood, and material texture cues; NEVER copy its building shape or layout).'
      );
    }
    sections.push(
      lockText,
      `USER REFINEMENT REQUEST: ${editInstruction.trim()}`,
      'Apply ONLY the requested modifications cleanly while keeping the rest of Image 2 and the exact structural geometry of Image 1 consistent. Output a single clean rendered image with no text overlays, borders, or watermarks.'
    );
  } else {
    sections.push(
      'You are a senior architectural visualization artist converting a raw 3D clay/massing model screenshot into a finished architectural rendering.',
      'IMAGE ROLES:',
      '- Image 1 is the SOURCE 3D MODEL SCREENSHOT. It defines the exact architecture, perspective, camera position, framing, and proportions.'
    );

    if (hasRefImage) {
      const refStrengthText =
        refInfluence === 'strong'
          ? 'Closely match the lighting mood, sky tone, color grading, material palette, and rendering style of Image 2.'
          : refInfluence === 'subtle'
          ? 'Take subtle inspiration from the color palette and lighting mood of Image 2.'
          : 'Transfer the architectural style, material textures, lighting atmosphere, and color palette from Image 2 onto the geometry of Image 1.';

      sections.push(
        `- Image 2 is the STYLE & MATERIAL REFERENCE IMAGE ONLY. ${refStrengthText} CRITICAL RULE: NEVER copy the building geometry, floor plan, camera angle, or silhouette from Image 2—only apply its visual style, materials, and lighting to Image 1's architecture.`
      );
    }

    sections.push(lockText);

    if (sourceDimensions && sourceDimensions.width && sourceDimensions.height) {
      sections.push(
        `Maintain the exact framing and aspect proportions of Image 1 (${sourceDimensions.width}x${sourceDimensions.height}) without cropping out the building or zooming in/out.`
      );
    }

    if (preset.prompt) {
      sections.push(`BASE RENDERING STYLE (${preset.name}): ${preset.prompt}`);
    }

    if (customPrompt && customPrompt.trim()) {
      sections.push(`ADDITIONAL USER STYLE / MATERIAL / SCENE INSTRUCTIONS: ${customPrompt.trim()}`);
    }

    if (!preset.prompt && (!customPrompt || !customPrompt.trim()) && !hasRefImage) {
      sections.push(
        'Render this 3D model into a clean, realistic architectural daylight photograph with natural materials and balanced lighting.'
      );
    }

    sections.push(
      'OUTPUT REQUIREMENT: Return a single clean full-bleed architectural rendering matching Image 1 framing. No UI overlays, no text labels, no split-screen, no borders, no watermarks.'
    );
  }

  return sections.join('\n\n');
}

async function callGeminiImageApi({ apiKey, model, parts, aspectRatio, imageSize }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const makePayload = (includeImageSize) => {
    const imageConfig = {};
    if (aspectRatio && aspectRatio !== 'auto_model') {
      imageConfig.aspectRatio = aspectRatio;
    }
    if (includeImageSize && imageSize && imageSize !== 'default') {
      imageConfig.imageSize = imageSize;
    }

    const generationConfig = {
      responseModalities: ['TEXT', 'IMAGE']
    };
    if (Object.keys(imageConfig).length > 0) {
      generationConfig.imageConfig = imageConfig;
    }

    return {
      contents: [
        {
          role: 'user',
          parts
        }
      ],
      generationConfig
    };
  };

  const shouldTryImageSize =
    Boolean(imageSize && imageSize !== 'default') && !model.includes('2.5-flash-image');

  let response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(makePayload(shouldTryImageSize))
  });

  let data = await response.json().catch(() => ({}));

  // Auto-fallback if model rejects imageSize or imageConfig
  if (!response.ok && shouldTryImageSize) {
    const errMsg = data?.error?.message || '';
    if (/imageSize|image_size|imageConfig|image_config|Invalid/i.test(errMsg)) {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(makePayload(false))
      });
      data = await response.json().catch(() => ({}));
    }
  }

  if (!response.ok) {
    const apiErr = data?.error?.message || `HTTP ${response.status}`;
    const err = new Error(`Gemini API 錯誤 (${response.status}): ${apiErr}`);
    err.statusCode = response.status;
    err.raw = data;
    throw err;
  }

  const candidates = data?.candidates || [];
  let imageBase64 = null;
  let imageMime = 'image/png';
  const notes = [];

  for (const cand of candidates) {
    const candParts = cand?.content?.parts || [];
    for (const part of candParts) {
      const inline = part.inlineData || part.inline_data;
      if (inline && inline.data && !imageBase64) {
        imageBase64 = inline.data;
        imageMime = inline.mimeType || inline.mime_type || 'image/png';
      } else if (part.text) {
        notes.push(part.text);
      }
    }
  }

  if (!imageBase64) {
    const finishReason = candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || 'UNKNOWN';
    const noteText = notes.join(' ').trim();
    throw new Error(
      `模型沒有回傳圖片（原因：${finishReason}）${noteText ? `。模型回應：${noteText}` : '。請確認選擇的模型支援生圖（例如 gemini-2.5-flash-image / gemini-3.1-flash-image-preview / gemini-3-pro-image-preview）。'}`
    );
  }

  return {
    imageBase64,
    imageMime,
    note: notes.join('\n').trim()
  };
}

function saveOutputImage(imageBase64, imageMime, styleKey, isFollowUp) {
  const ext = imageMime.includes('jpeg') || imageMime.includes('jpg') ? 'jpg' : 'png';
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(
    now.getHours()
  )}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const tag = isFollowUp ? 'refine' : (styleKey || 'render').replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `render_${stamp}_${tag}.${ext}`;
  const fullPath = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(fullPath, Buffer.from(imageBase64, 'base64'));
  return { filename, fullPath };
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${HOST}:${PORT}`);
    const pathname = urlObj.pathname;

    if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
      const htmlPath = path.join(__dirname, 'index.html');
      const html = fs.readFileSync(htmlPath, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        outputDir: OUTPUT_DIR,
        presets: Object.entries(STYLE_PRESETS).map(([key, val]) => ({
          key,
          name: val.name,
          prompt: val.prompt
        }))
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/models') {
      const body = await readJsonBody(req);
      const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        sendJson(res, 400, { error: '請先輸入 Gemini API Key' });
        return;
      }

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${encodeURIComponent(
          apiKey
        )}`
      );
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        sendJson(res, resp.status, {
          error: data?.error?.message || `查詢模型失敗 (HTTP ${resp.status})`
        });
        return;
      }

      const allModels = (data.models || [])
        .map((m) => ({
          id: (m.name || '').replace(/^models\//, ''),
          displayName: m.displayName || m.name,
          description: m.description || '',
          methods: m.supportedGenerationMethods || []
        }))
        .filter((m) => m.methods.includes('generateContent'));

      const imageModels = allModels.filter((m) =>
        /image|banana|imagen/i.test(`${m.id} ${m.displayName} ${m.description}`)
      );

      sendJson(res, 200, {
        ok: true,
        imageModels,
        totalGenerateContentModels: allModels.length
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/render') {
      const body = await readJsonBody(req);
      const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        sendJson(res, 400, { error: '請先輸入 Gemini API Key' });
        return;
      }

      const baseImg = parseDataUrl(body.baseImage);
      if (!baseImg) {
        sendJson(res, 400, { error: '請先上傳素模截圖' });
        return;
      }

      const refImg = parseDataUrl(body.refImage);
      const prevImg = parseDataUrl(body.previousResultImage);
      const isFollowUp = Boolean(prevImg && body.editInstruction && body.editInstruction.trim());

      const model = (body.model || 'gemini-2.5-flash-image').trim();
      const promptText = buildRenderPrompt({
        domain: body.domain || 'exterior',
        styleKey: body.styleKey,
        customPrompt: body.customPrompt,
        hasRefImage: Boolean(refImg),
        refInfluence: body.refInfluence || 'balanced',
        geometryLock: body.geometryLock || 'strict',
        isFollowUp,
        editInstruction: body.editInstruction || '',
        sourceDimensions: body.sourceDimensions || null
      });

      const parts = [{ text: promptText }];
      parts.push({
        inline_data: {
          mime_type: baseImg.mimeType,
          data: baseImg.data
        }
      });

      if (isFollowUp && prevImg) {
        parts.push({
          inline_data: {
            mime_type: prevImg.mimeType,
            data: prevImg.data
          }
        });
      }

      if (refImg) {
        parts.push({
          inline_data: {
            mime_type: refImg.mimeType,
            data: refImg.data
          }
        });
      }

      const result = await callGeminiImageApi({
        apiKey,
        model,
        parts,
        aspectRatio: body.aspectRatio || 'auto_model',
        imageSize: body.imageSize || '2K'
      });

      let saved = null;
      if (body.autoSave !== false) {
        try {
          saved = saveOutputImage(result.imageBase64, result.imageMime, body.styleKey, isFollowUp);
        } catch (saveErr) {
          console.error('Save error:', saveErr.message);
        }
      }

      sendJson(res, 200, {
        ok: true,
        imageDataUrl: `data:${result.imageMime};base64,${result.imageBase64}`,
        note: result.note,
        savedFile: saved ? saved.filename : null,
        savedPath: saved ? saved.fullPath : null,
        usedPrompt: promptText,
        model
      });
      return;
    }

    sendJson(res, 404, { error: 'Not Found' });
  } catch (err) {
    console.error('[Server Error]', err);
    sendJson(res, err.statusCode || 500, {
      error: err.message || '伺服器內部錯誤'
    });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`==================================================`);
  console.log(`  Gemini SketchUp Clay Render Studio 已啟動`);
  console.log(`  請在瀏覽器開啟：http://${HOST}:${PORT}`);
  console.log(`  算圖輸出資料夾：${OUTPUT_DIR}`);
  console.log(`==================================================`);
});

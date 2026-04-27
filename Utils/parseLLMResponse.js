function normalizeNewlines(s) {
  return s.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function stripCodeFenceAndComments(s) {
  // Remove /**/ style comments
  let out = s.replace(/\/\*[\s\S]*?\*\//g, '');
  // Remove triple backtick code fences
  out = out.replace(/```[\s\S]*?```/g, '');
  // Remove HTML tags
  out = out.replace(/<\/?[^>]+(>|$)/g, '');
  return out;
}

function linesToArray(s) {
  return s.split(/\n+/).map(l => l.trim()).filter(Boolean);
}

function parseLLMResponse(raw) {
  if (!raw) return { raw: '', sections: {} };

  let text = String(raw);

  // Normalize newlines
  text = normalizeNewlines(text);
  
  // Strip code fences and comments
  text = stripCodeFenceAndComments(text);

  // Replace suspicious tokens like '/n' or '\n' that were double escaped
  text = text.replace(/\\n/g, '\n').replace(/\/n/g, '\n');

  const lines = linesToArray(text);

  const result = {
    fertilizers: [],
    seeds: [],
    duration: {
      sowingToHarvest: null,
      sowingToFlowering: null,
      floweringToHarvest: null
    },
    harvest_time: null,
    steps: [],
    risks: [],
    notes: '',
    raw: text
  };

  // Basic extraction heuristics
  for (const line of lines) {
    const low = line.toLowerCase();
    
    // Skip empty lines
    if (!line.trim()) continue;

    // bullets
    if (/^(?:-|\*|\u2022|\d+\.)\s?/.test(line)) {
      const item = line.replace(/^(?:-|\*|\u2022|\d+\.)\s?/, '').trim();
      
      // categorize by keywords
      if (/fertil/i.test(item) && !/seed/i.test(item)) {
        result.fertilizers.push(item);
      } else if (/seed|variet/i.test(item)) {
        result.seeds.push(item);
      } else if (/risk|disease|pest|warning/i.test(item)) {
        result.risks.push(item);
      } else if (/step|process|procedure|action/i.test(item)) {
        result.steps.push(item);
      } else {
        result.steps.push(item);
      }
      continue;
    }

    // key: value lines
    const kv = line.match(/^([A-Za-z\s]+)\s*[:\-]\s*(.+)$/);
    if (kv) {
      const key = kv[1].trim().toLowerCase();
      const val = kv[2].trim();
      
      if (key.includes('fertil')) {
        result.fertilizers.push(val);
      } else if (key.includes('seed') || key.includes('variet')) {
        result.seeds.push(val);
      } else if (key.includes('duration') || key.includes('sowing to harvest')) {
        result.duration.sowingToHarvest = val;
      } else if (key.includes('harvest')) {
        result.harvest_time = val;
      } else if (key.includes('risk') || key.includes('disease') || key.includes('pest')) {
        result.risks.push(val);
      } else if (key.includes('step') || key.includes('process')) {
        result.steps.push(val);
      } else {
        result.notes += (result.notes ? '\n' : '') + `${kv[1].trim()}: ${val}`;
      }
      continue;
    }

    // detect durations inside line
    const durMatch = line.match(/(\d+\s*(?:day|days|week|weeks|month|months))/i);
    if (durMatch && !result.duration.sowingToHarvest) {
      result.duration.sowingToHarvest = durMatch[1];
    }

    // Detect sowing to flowering
    const sowingFloweringMatch = line.match(/sowing.*?flowering.*?(\d+\s*(?:day|days|week|weeks|month|months))/i);
    if (sowingFloweringMatch) {
      result.duration.sowingToFlowering = sowingFloweringMatch[1];
    }

    // Detect flowering to harvest
    const floweringHarvestMatch = line.match(/flowering.*?harvest.*?(\d+\s*(?:day|days|week|weeks|month|months))/i);
    if (floweringHarvestMatch) {
      result.duration.floweringToHarvest = floweringHarvestMatch[1];
    }

    // fallback: push as step if nothing else and line is substantial
    if (line.length > 20 && !result.steps.includes(line)) {
      result.steps.push(line);
    }
  }

  // post-process arrays to dedupe
  result.fertilizers = Array.from(new Set(result.fertilizers));
  result.seeds = Array.from(new Set(result.seeds));
  result.steps = Array.from(new Set(result.steps));
  result.risks = Array.from(new Set(result.risks));

  // Clean up notes
  result.notes = result.notes.trim();

  return result;
}

module.exports = { parseLLMResponse, normalizeNewlines, stripCodeFenceAndComments, linesToArray };

// Model-specific hardware specs for every mobile in the catalog:
// [ramStorage, processor, rearCamera, frontCamera, display, battery, os, extra]

export const getMobileSpecs = (name) => {
  const row = EXACT_MOBILE_SPECS[name];
  if (row) {
    return {
      "RAM & Storage": row[0],
      Processor: row[1],
      "Rear Camera": row[2],
      "Front Camera": row[3],
      Display: row[4],
      Battery: row[5],
      OS: row[6],
      Highlights: row[7],
    };
  }

  const storageMatch = name.match(/\b(\d+\s?(?:GB|TB))\b/i);
  const specs = {};
  if (storageMatch) specs["RAM & Storage"] = `8 GB RAM | ${storageMatch[1].toUpperCase()} ROM`;
  if (/\b5G\b/i.test(name)) specs.Network = "5G Enabled";
  return specs;
};

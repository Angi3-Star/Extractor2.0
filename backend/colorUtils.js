/**
 * Color Utility Functions for generating color scales
 */

// Convert RGB to HSL
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

// Convert HSL to Hex
function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  
  return `#${f(0)}${f(8)}${f(4)}`;
}

// Convert Hex to RGB
function hexToRgb(hex) {
  const cleanHex = hex.replace('#', '');
  return {
    r: parseInt(cleanHex.substring(0, 2), 16),
    g: parseInt(cleanHex.substring(2, 4), 16),
    b: parseInt(cleanHex.substring(4, 6), 16)
  };
}

// Generate a complete color scale (50-950)
function generateColorScale(hexColor) {
  const { r, g, b } = hexToRgb(hexColor);
  const hsl = rgbToHsl(r, g, b);
  
  const scale = {};
  const levels = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  
  levels.forEach(level => {
    let lightness;
    let saturation = hsl.s;
    
    switch(level) {
      case 50:
        lightness = 95;
        saturation = Math.min(hsl.s * 1.2, 100);
        break;
      case 100:
        lightness = 90;
        saturation = Math.min(hsl.s * 1.1, 100);
        break;
      case 200:
        lightness = 80;
        saturation = Math.min(hsl.s * 1.05, 100);
        break;
      case 300:
        lightness = 70;
        saturation = hsl.s;
        break;
      case 400:
        lightness = 60;
        saturation = Math.max(hsl.s * 0.95, 0);
        break;
      case 500:
        lightness = hsl.l;
        saturation = hsl.s;
        break;
      case 600:
        lightness = Math.max(hsl.l - 10, 5);
        saturation = Math.max(hsl.s * 0.9, 0);
        break;
      case 700:
        lightness = Math.max(hsl.l - 20, 5);
        saturation = Math.max(hsl.s * 0.8, 0);
        break;
      case 800:
        lightness = Math.max(hsl.l - 30, 5);
        saturation = Math.max(hsl.s * 0.7, 0);
        break;
      case 900:
        lightness = Math.max(hsl.l - 40, 5);
        saturation = Math.max(hsl.s * 0.6, 0);
        break;
      case 950:
        lightness = 10;
        saturation = Math.max(hsl.s * 0.5, 20);
        break;
    }
    
    scale[level] = hslToHex(hsl.h, saturation, lightness);
  });
  
  return scale;
}

// Generate comprehensive CSS variables
function generateCSSVariables(themeData) {
  let css = ':root {\n';
  
  // Base colors
  css += `  /* ===== Base Colors ===== */\n`;
  css += `  --primary: ${themeData.primary};\n`;
  css += `  --secondary: ${themeData.secondary};\n`;
  css += `  --accent: ${themeData.accent};\n`;
  css += `  --background: ${themeData.background};\n`;
  css += `  --text-color: ${themeData.textColor};\n\n`;
  
  // Primary color scale
  css += `  /* ===== Primary Color Scale ===== */\n`;
  Object.entries(themeData.primaryScale).forEach(([level, color]) => {
    css += `  --primary-${level}: ${color};\n`;
  });
  
  // Secondary color scale
  css += `\n  /* ===== Secondary Color Scale ===== */\n`;
  Object.entries(themeData.secondaryScale).forEach(([level, color]) => {
    css += `  --secondary-${level}: ${color};\n`;
  });
  
  // Accent color scale
  css += `\n  /* ===== Accent Color Scale ===== */\n`;
  Object.entries(themeData.accentScale).forEach(([level, color]) => {
    css += `  --accent-${level}: ${color};\n`;
  });
  
  css += '\n  /* ===== Design Tokens ===== */\n';
  css += `  --gradient: linear-gradient(135deg, var(--primary-500), var(--secondary-500));\n`;
  css += `  --gradient-hover: linear-gradient(135deg, var(--primary-600), var(--secondary-600));\n`;
  css += `  --shadow-sm: 0 1px 2px rgba(0,0,0,0.05);\n`;
  css += `  --shadow: 0 4px 6px rgba(0,0,0,0.1);\n`;
  css += `  --shadow-lg: 0 10px 15px rgba(0,0,0,0.1);\n`;
  css += `  --border-radius-sm: 4px;\n`;
  css += `  --border-radius: 8px;\n`;
  css += `  --border-radius-lg: 16px;\n`;
  css += `  --transition: all 0.3s ease;\n`;
  
  css += '}\n';
  return css;
}

module.exports = {
  generateColorScale,
  generateCSSVariables,
  rgbToHsl,
  hslToHex,
  hexToRgb
};
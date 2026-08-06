class ThemeExtractor {
    constructor() {
        // Cache DOM elements
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.uploadBtn = document.getElementById('uploadBtn');
        this.previewContainer = document.getElementById('previewContainer');
        this.imagePreview = document.getElementById('imagePreview');
        this.removeImageBtn = document.getElementById('removeImage');
        this.imageInfo = document.getElementById('imageInfo');
        this.extractBtn = document.getElementById('extractBtn');

        this.resultsSection = document.getElementById('resultsSection');
        this.themeName = document.getElementById('themeName');
        this.themeDescription = document.getElementById('themeDescription');
        this.themeBaseColors = document.getElementById('themeBaseColors');
        this.colorPalette = document.getElementById('scalesContainer'); // Map colorPalette to scalesContainer

        this.toastContainer = document.getElementById('toastContainer');

        this.selectedFile = null;
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Upload trigger click events
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.uploadBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.fileInput.click();
        });

        // File selection change event
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // Drag and drop event listeners
        ['dragenter', 'dragover'].forEach(eventName => {
            this.uploadArea.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.uploadArea.classList.add('drag-over');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            this.uploadArea.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.uploadArea.classList.remove('drag-over');
            }, false);
        });

        this.uploadArea.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files.length) {
                this.handleFile(files[0]);
            }
        });

        // Reset/remove selected image
        this.removeImageBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.resetUpload();
        });

        // Click event for theme extraction
        this.extractBtn.addEventListener('click', () => this.extractTheme());

    }

    handleFileSelect(e) {
        const files = e.target.files;
        if (files.length) {
            this.handleFile(files[0]);
        }
    }

    handleFile(file) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
            this.showNotification('Only image files (PNG, JPG, GIF, SVG, WebP) are allowed.', 'error');
            return;
        }

        // Validate file size (10MB limit)
        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) {
            this.showNotification('File is too large. Max size is 10MB.', 'error');
            return;
        }

        this.selectedFile = file;
        this.imageInfo.textContent = `${file.name} (${this.formatBytes(file.size)})`;

        // Render preview image
        const reader = new FileReader();
        reader.onload = (e) => {
            this.imagePreview.src = e.target.result;
            this.uploadArea.style.display = 'none';
            this.previewContainer.style.display = 'block';
            this.extractBtn.disabled = false;
        };
        reader.readAsDataURL(file);
    }

    resetUpload() {
        this.selectedFile = null;
        this.fileInput.value = '';
        this.imagePreview.src = '';
        this.previewContainer.style.display = 'none';
        this.uploadArea.style.display = 'block';
        this.extractBtn.disabled = true;
    }

    async extractTheme() {
        if (!this.selectedFile) return;

        this.setLoading(true);

        const formData = new FormData();
        formData.append('image', this.selectedFile);

        try {
            const response = await fetch('/api/extract-theme', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.error || 'Failed to extract theme');
            }

            this.applyTheme(data);
            this.showNotification('Theme extracted and applied successfully!', 'success');
        } catch (error) {
            console.error('Theme extraction failed:', error);
            this.showNotification(error.message || 'An error occurred during theme extraction.', 'error');
        } finally {
            this.setLoading(false);
        }
    }

    setLoading(isLoading) {
        const content = this.extractBtn.querySelector('.btn-content');
        const loader = this.extractBtn.querySelector('.btn-loader');

        if (isLoading) {
            this.extractBtn.disabled = true;
            content.style.display = 'none';
            loader.style.display = 'flex';
        } else {
            this.extractBtn.disabled = false;
            content.style.display = 'flex';
            loader.style.display = 'none';
        }
    }

    applyTheme(themeData) {
        // Dynamically change website theme by overriding custom variables on the document root
        const root = document.documentElement;

        // Base Colors
        root.style.setProperty('--primary', themeData.primary);
        root.style.setProperty('--secondary', themeData.secondary);
        root.style.setProperty('--accent', themeData.accent);
        root.style.setProperty('--background', themeData.background);
        root.style.setProperty('--text-color', themeData.textColor);

        // Scales - Primary
        Object.entries(themeData.primaryScale).forEach(([level, val]) => {
            root.style.setProperty(`--primary-${level}`, val);
        });

        // Scales - Secondary
        Object.entries(themeData.secondaryScale).forEach(([level, val]) => {
            root.style.setProperty(`--secondary-${level}`, val);
        });

        // Scales - Accent
        Object.entries(themeData.accentScale).forEach(([level, val]) => {
            root.style.setProperty(`--accent-${level}`, val);
        });

        // Display results page elements
        this.resultsSection.style.display = 'block';
        this.themeName.textContent = themeData.themeName;
        this.themeDescription.textContent = themeData.description;

        // Display Base Colors in grid
        this.themeBaseColors.innerHTML = '';
        this.themeBaseColors.appendChild(this.createBaseColorItem('Primary', themeData.primary));
        this.themeBaseColors.appendChild(this.createBaseColorItem('Secondary', themeData.secondary));
        this.themeBaseColors.appendChild(this.createBaseColorItem('Accent', themeData.accent));
        this.themeBaseColors.appendChild(this.createBaseColorItem('Background', themeData.background));
        this.themeBaseColors.appendChild(this.createBaseColorItem('Text Color', themeData.textColor));

        // Display full Color Scales
        this.displayColorScales(themeData);


        // Scroll smoothly to results
        setTimeout(() => {
            this.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    createBaseColorItem(name, hex) {
        const item = document.createElement('div');
        item.className = 'base-color-item';

        const swatch = document.createElement('div');
        swatch.className = 'base-color-swatch';
        swatch.style.backgroundColor = hex;
        swatch.title = `Click to copy ${hex}`;
        swatch.addEventListener('click', () => {
            this.copyToClipboard(hex, `Copied ${name} color (${hex})`);
        });

        const label = document.createElement('div');
        label.className = 'base-color-name';
        label.textContent = name;

        const code = document.createElement('div');
        code.className = 'base-color-hex';
        code.textContent = hex;

        item.appendChild(swatch);
        item.appendChild(label);
        item.appendChild(code);
        return item;
    }

    displayColorScales(themeData) {
        // Clear previous palette
        this.colorPalette.innerHTML = '';

        // Display Primary Scale
        this.addScaleSection('Primary', themeData.primaryScale, themeData.primary);

        // Display Secondary Scale
        this.addScaleSection('Secondary', themeData.secondaryScale, themeData.secondary);

        // Display Accent Scale
        this.addScaleSection('Accent', themeData.accentScale, themeData.accent);
    }

    addScaleSection(title, scale, baseColor) {
        const section = document.createElement('div');
        section.className = 'scale-section';

        const header = document.createElement('div');
        header.className = 'scale-header';

        const heading = document.createElement('h3');
        heading.className = 'scale-title';
        heading.textContent = `${title} Scale`;
        heading.style.color = baseColor;

        const baseColorBadge = document.createElement('span');
        baseColorBadge.className = 'scale-base-color';
        baseColorBadge.textContent = baseColor;
        baseColorBadge.title = `Click to copy base color`;
        baseColorBadge.addEventListener('click', () => {
            this.copyToClipboard(baseColor, `Copied ${title} base color (${baseColor})`);
        });

        header.appendChild(heading);
        header.appendChild(baseColorBadge);
        section.appendChild(header);

        const scaleGrid = document.createElement('div');
        scaleGrid.className = 'scale-grid';

        // Create swatches from 50 to 950
        const levels = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

        levels.forEach(level => {
            const swatch = document.createElement('div');
            swatch.className = 'scale-swatch';
            swatch.style.backgroundColor = scale[level];
            swatch.setAttribute('data-color', scale[level]);

            // Add level label
            const label = document.createElement('span');
            label.className = 'scale-label';
            label.textContent = level;
            swatch.appendChild(label);

            // Add hex value on hover
            const hexValue = document.createElement('span');
            hexValue.className = 'scale-hex';
            hexValue.textContent = scale[level];
            swatch.appendChild(hexValue);

            // Click to copy swatch color
            swatch.addEventListener('click', () => {
                this.copyToClipboard(scale[level], `Copied ${title} ${level} (${scale[level]})`);
            });

            scaleGrid.appendChild(swatch);
        });

        section.appendChild(scaleGrid);
        this.colorPalette.appendChild(section);
    }

    copyToClipboard(text, successMessage) {
        navigator.clipboard.writeText(text).then(() => {
            this.showNotification(successMessage, 'success');
        }).catch(err => {
            console.error('Failed to copy text:', err);
            this.showNotification('Failed to copy to clipboard', 'error');
        });
    }

    showNotification(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        this.toastContainer.appendChild(toast);

        // Automatically remove toast after animation completes (3 seconds)
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }
}

// Instantiate ThemeExtractor on page load
document.addEventListener('DOMContentLoaded', () => {
    window.themeExtractor = new ThemeExtractor();
});
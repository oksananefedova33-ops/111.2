(function() {
  'use strict';

  class CanvasHeightManager {
    constructor() {
      this.currentHeight = 1500;
      this.originalHeight = 1500;
      this.modal = null;
      this.init();
    }

    async init() {
      await this.loadSettings();
      this.createButton();
      this.createModal();
      this.applyHeight(false); // Применить без сохранения
    }

    async loadSettings() {
      try {
        const resp = await fetch('/ui/canvas-height/canvas-height-api.php?action=get', {
          cache: 'no-store'
        });
        const data = await resp.json();
        if (data.ok) {
          this.currentHeight = data.height;
          this.originalHeight = data.height;
        }
      } catch (e) {
        console.error('Ошибка загрузки настроек высоты:', e);
      }
    }

    createButton() {
      const topbar = document.querySelector('.topbar');
      if (!topbar) return;

      const btn = document.createElement('button');
      btn.id = 'btnCanvasHeight';
      btn.className = 'btn';
      btn.textContent = 'Высота холста';
      btn.addEventListener('click', () => this.openModal());

      // Вставляем после кнопки "Сохранить"
      const saveBtn = document.querySelector('#btnSave');
      if (saveBtn) {
        saveBtn.parentNode.insertBefore(btn, saveBtn.nextSibling);
      } else {
        topbar.appendChild(btn);
      }
    }

    createModal() {
      const modalHTML = `
        <div class="canvas-height-modal" id="canvasHeightModal">
          <div class="canvas-height-content">
            <h2>Настройка высоты холста</h2>
            
            <div class="canvas-height-description">
              Установите глобальную высоту холста редактора. 
              Изменения применятся ко всем страницам (редактор, фронт, экспорт).
            </div>

            <div class="canvas-height-current">
              <div class="canvas-height-current-label">Текущая высота</div>
              <div class="canvas-height-current-value" id="currentHeightDisplay">
                ${this.currentHeight}px
              </div>
            </div>

            <div class="canvas-height-input-group">
              <label for="canvasHeightInput">Новая высота холста</label>
              <div class="canvas-height-input-wrapper">
                <input 
                  type="number" 
                  id="canvasHeightInput" 
                  min="1500" 
                  max="10000" 
                  step="100"
                  value="${this.currentHeight}"
                >
                <span class="canvas-height-unit">px</span>
              </div>
            </div>

            <input 
              type="range" 
              id="canvasHeightSlider" 
              class="canvas-height-slider"
              min="1500" 
              max="10000" 
              step="100"
              value="${this.currentHeight}"
            >

            <div class="canvas-height-presets">
              <button data-height="1500">Стандарт<br>1500px</button>
              <button data-height="2500">Средняя<br>2500px</button>
              <button data-height="4000">Большая<br>4000px</button>
              <button data-height="6000">Огромная<br>6000px</button>
            </div>

            <div class="canvas-height-actions">
              <button class="canvas-height-btn-cancel" id="btnCancelHeight">
                Отмена
              </button>
              <button class="canvas-height-btn-reset" id="btnResetHeight">
                Сброс
              </button>
              <button class="canvas-height-btn-save" id="btnSaveHeight">
                Применить
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.insertAdjacentHTML('beforeend', modalHTML);
      this.modal = document.getElementById('canvasHeightModal');
      this.bindModalEvents();
    }

    bindModalEvents() {
      const input = document.getElementById('canvasHeightInput');
      const slider = document.getElementById('canvasHeightSlider');
      const display = document.getElementById('currentHeightDisplay');

      // Синхронизация input и slider
      const updateValue = (value) => {
        const val = Math.max(1500, Math.min(10000, parseInt(value) || 1500));
        input.value = val;
        slider.value = val;
        display.textContent = val + 'px';
        this.currentHeight = val;
      };

      input.addEventListener('input', (e) => updateValue(e.target.value));
      slider.addEventListener('input', (e) => updateValue(e.target.value));

      // Пресеты
      document.querySelectorAll('.canvas-height-presets button').forEach(btn => {
        btn.addEventListener('click', () => {
          const height = parseInt(btn.dataset.height);
          updateValue(height);
          
          // Подсветка активного пресета
          document.querySelectorAll('.canvas-height-presets button').forEach(b => {
            b.classList.remove('active');
          });
          btn.classList.add('active');
        });
      });

      // Закрытие модалки
      document.getElementById('btnCancelHeight').addEventListener('click', () => {
        this.closeModal();
        this.currentHeight = this.originalHeight; // Восстановить исходное значение
      });

      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) {
          this.closeModal();
          this.currentHeight = this.originalHeight;
        }
      });

      // Сохранение
      document.getElementById('btnSaveHeight').addEventListener('click', () => {
        this.saveHeight();
      });

      // Сброс
      document.getElementById('btnResetHeight').addEventListener('click', () => {
        if (confirm('Сбросить высоту холста на стандартное значение (1500px)?')) {
          this.resetHeight();
        }
      });

      // ESC для закрытия
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.modal.classList.contains('show')) {
          this.closeModal();
          this.currentHeight = this.originalHeight;
        }
      });
    }

    openModal() {
      this.modal.classList.add('show');
      document.getElementById('canvasHeightInput').focus();
    }

    closeModal() {
      this.modal.classList.remove('show');
    }

    async saveHeight() {
      try {
        const fd = new FormData();
        fd.append('action', 'save');
        fd.append('height', this.currentHeight);

        const resp = await fetch('/ui/canvas-height/canvas-height-api.php', {
          method: 'POST',
          body: fd,
          cache: 'no-store'
        });

        const data = await resp.json();
        
        if (data.ok) {
          this.originalHeight = this.currentHeight;
          this.applyHeight(true);
          this.closeModal();
          this.showSuccess('✅ Высота холста успешно изменена!');
        } else {
          alert('Ошибка: ' + (data.error || 'Неизвестная ошибка'));
        }
      } catch (e) {
        console.error('Ошибка сохранения:', e);
        alert('Ошибка сохранения настроек');
      }
    }

    async resetHeight() {
      try {
        const resp = await fetch('/ui/canvas-height/canvas-height-api.php?action=reset', {
          cache: 'no-store'
        });
        const data = await resp.json();
        
        if (data.ok) {
          this.currentHeight = 1500;
          this.originalHeight = 1500;
          this.applyHeight(true);
          this.closeModal();
          this.showSuccess('✅ Высота холста сброшена на стандартное значение');
        }
      } catch (e) {
        console.error('Ошибка сброса:', e);
        alert('Ошибка сброса настроек');
      }
    }

    applyHeight(reload = false) {
  const stage = document.getElementById('stage');
  if (stage) {
    stage.style.height = this.currentHeight + 'px';
    stage.style.minHeight = Math.min(720, this.currentHeight) + 'px';
    
    // Обновляем wrap контейнер
    const wrap = document.querySelector('.wrap');
    if (wrap) {
      wrap.style.minHeight = this.currentHeight + 'px';
    }
  }

  // Обновляем глобальные константы
  window.EDITOR_H = this.currentHeight;
  window.CANVAS_HEIGHT_GLOBAL = this.currentHeight;
  
  console.log('✅ Применена высота холста:', this.currentHeight + 'px');

  // Если нужна перезагрузка для применения изменений
  if (reload) {
    setTimeout(() => {
      if (confirm('Перезагрузить редактор для применения изменений?\n\nЭто нужно для корректного отображения элементов.')) {
        location.reload();
      }
    }, 500);
  }
}

    showSuccess(message) {
      let successDiv = document.querySelector('.canvas-height-success');
      
      if (!successDiv) {
        successDiv = document.createElement('div');
        successDiv.className = 'canvas-height-success';
        document.body.appendChild(successDiv);
      }

      successDiv.textContent = message;
      successDiv.classList.add('show');

      setTimeout(() => {
        successDiv.classList.remove('show');
      }, 3000);
    }
  }

  // Инициализация при загрузке
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      new CanvasHeightManager();
    });
  } else {
    new CanvasHeightManager();
  }
})();
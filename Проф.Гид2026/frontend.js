// frontend.js
export class ProfessionUI {
    constructor(api) {
        this.api = api;
        this.cardsContainer = document.getElementById('cardsContainer');
        this.searchInput = document.getElementById('searchInput');
        this.sphereContainer = document.getElementById('sphereFilterContainer');
        this.modal = document.getElementById('profModal');
        this.closeModalBtn = document.getElementById('closeModal');
        this.modalBody = document.getElementById('modalBody');
        this.comparePanel = document.getElementById('comparePanel');
        this.compareTableContainer = document.getElementById('compareTableContainer');
        
        this.currentSphere = "all";
        this.currentSearch = "";
        this.currentSalaryFrom = "";
        this.currentSalaryTo = "";
        this.currentStarsFilter = "all";
        this.selectedForCompare = new Set();
        
        this.init();
    }
    
    init() {
        this.renderSphereButtons();
        this.initFilters();
        this.renderCards();
        this.renderComparePanel();
        this.initEventListeners();
    }
    
    renderSphereButtons() {
        const sphereNames = {
            "all": "Все профессии",
            "IT": "💻 IT",
            "Медицина": "🩺 Медицина",
            "Образование": "📚 Образование",
            "Инженерия": "⚙️ Инженерия",
            "Рабочие специальности": "🔧 Рабочие специальности",
            "Управление": "📊 Управление"
        };
        const spheres = ["all", ...this.api.getUniqueSpheres()];
        this.sphereContainer.innerHTML = spheres.map(sphere => {
            const displayName = sphereNames[sphere] || sphere;
            const activeClass = this.currentSphere === sphere ? "active" : "";
            return `<button class="sphere-btn ${activeClass}" data-sphere="${sphere}">${displayName}</button>`;
        }).join('');
    }
    
    renderCards() {
        const filtered = this.api.filterProfessions({
            sphere: this.currentSphere,
            search: this.currentSearch,
            salaryFrom: this.currentSalaryFrom,
            salaryTo: this.currentSalaryTo,
            starsFilter: this.currentStarsFilter
        });
        
        if (filtered.length === 0) {
            this.cardsContainer.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:3rem;">😔 По вашему запросу ничего не найдено</div>`;
            return;
        }
        
        this.cardsContainer.innerHTML = filtered.map(prof => `
            <div class="prof-card" data-id="${prof.id}">
                <input type="checkbox" class="checkbox-compare" data-id="${prof.id}" ${this.selectedForCompare.has(prof.id) ? 'checked' : ''}>
                <div class="card-header">
                    <span class="card-icon">${prof.icon}</span>
                    <span class="card-title">${prof.title}</span>
                </div>
                <div class="card-desc">${prof.shortDesc}</div>
                <div class="card-salary">💰 ${prof.salaryRange}</div>
                <div class="stars">${"★".repeat(Math.floor(prof.demand))}${"☆".repeat(5-Math.floor(prof.demand))}</div>
                <span class="badge-sphere">${prof.sphere}</span>
            </div>
        `).join('');
        
        this.attachCardEventListeners(filtered);
    }
    
    attachCardEventListeners(filtered) {
        document.querySelectorAll('.prof-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (e.target.classList.contains('checkbox-compare')) return;
                const id = parseInt(card.dataset.id);
                const prof = this.api.getProfessionById(id);
                if (prof) this.openModal(prof);
            });
        });
        
        document.querySelectorAll('.checkbox-compare').forEach(cb => {
            cb.addEventListener('change', (e) => {
                e.stopPropagation();
                let id = parseInt(cb.dataset.id);
                if (cb.checked) {
                    if (this.selectedForCompare.size < 4) {
                        this.selectedForCompare.add(id);
                    } else {
                        cb.checked = false;
                        alert("Можно сравнить не более 4 профессий");
                    }
                } else {
                    this.selectedForCompare.delete(id);
                }
                this.renderComparePanel();
                this.renderCards();
            });
        });
        
        filtered.forEach(prof => {
            let card = document.querySelector(`.prof-card[data-id="${prof.id}"]`);
            if (card && this.selectedForCompare.has(prof.id)) {
                card.classList.add('selected');
            } else if (card) {
                card.classList.remove('selected');
            }
        });
    }
    
    renderComparePanel() {
        if (this.selectedForCompare.size === 0) {
            this.comparePanel.style.display = 'none';
            return;
        }
        this.comparePanel.style.display = 'block';
        let selectedProfs = this.api.getProfessionsForCompare([...this.selectedForCompare]);
        let html = '<table class="compare-table"><thead><tr><th>Параметр</th>';
        selectedProfs.forEach(p => {
            html += `<th>${p.icon} ${p.title}<br><button class="remove-compare" data-id="${p.id}">✖ Убрать</button></th>`;
        });
        html += '</tr></thead><tbody>';
        html += `<tr><td>💰 Зарплата</td>${selectedProfs.map(p => `<td>${p.salaryRange}</td>`).join('')}</tr>`;
        html += `<tr><td>⭐ Востребованность</td>${selectedProfs.map(p => `<td>${"★".repeat(Math.floor(p.demand))}${"☆".repeat(5-Math.floor(p.demand))} (${p.demand}/5)</td>`).join('')}</tr>`;
        html += `<tr><td>📊 Сложность</td>${selectedProfs.map(p => `<td>${Math.floor(p.demand)}/5</td>`).join('')}</tr>`;
        html += `<tr><td>🎓 Срок обучения</td>${selectedProfs.map(p => `<td>${p.whereToStudy[0] || '—'}</td>`).join('')}</tr>`;
        html += `<tr><td>⚙️ Ключевые навыки</td>${selectedProfs.map(p => `<td>${p.skills.slice(0, 3).join(', ')}${p.skills.length > 3 ? '...' : ''}</td>`).join('')}</tr>`;
        html += '</tbody></table>';
        this.compareTableContainer.innerHTML = html;
        
        document.querySelectorAll('.remove-compare').forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectedForCompare.delete(parseInt(btn.dataset.id));
                this.renderComparePanel();
                this.renderCards();
            });
        });
    }
    
    openModal(prof) {
        this.modalBody.innerHTML = `
            <h1>${prof.icon} ${prof.title}</h1>
            <img class="modal-img" src="${prof.placeholderImg}" alt="${prof.title}" onerror="this.src='https://placehold.co/600x400/e2e8f0/475569?text=Фото'">
            <p>${prof.fullDesc}</p>
            <h3>🎓 Где учиться:</h3>
            <ul>${prof.whereToStudy.map(s => `<li>${s}</li>`).join('')}</ul>
            <h3>⚙️ Ключевые навыки:</h3>
            <div class="skills-list">${prof.skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}</div>
            <h3>💰 Зарплаты по уровням:</h3>
            <div class="salary-grid">
                <div class="salary-item"><strong>Начинающий</strong><br>${prof.salaryByLevel.Junior}</div>
                <div class="salary-item"><strong>Опытный</strong><br>${prof.salaryByLevel.Middle}</div>
                <div class="salary-item"><strong>Профессионал</strong><br>${prof.salaryByLevel.Senior}</div>
            </div>
            <div class="pros-cons">
                <div class="pros"><h4>✅ Плюсы</h4><ul>${prof.pros.map(p => `<li>${p}</li>`).join('')}</ul></div>
                <div class="cons"><h4>⚠️ Минусы</h4><ul>${prof.cons.map(c => `<li>${c}</li>`).join('')}</ul></div>
            </div>
        `;
        this.modal.style.display = "flex";
    }
    
    initFilters() {
        const salaryFrom = document.getElementById('salaryFrom');
        const salaryTo = document.getElementById('salaryTo');
        salaryFrom.addEventListener('input', (e) => {
            this.currentSalaryFrom = parseInt(e.target.value) || "";
            this.renderCards();
            this.renderComparePanel();
        });
        salaryTo.addEventListener('input', (e) => {
            this.currentSalaryTo = parseInt(e.target.value) || "";
            this.renderCards();
            this.renderComparePanel();
        });
        
        const starBtns = document.querySelectorAll('.star-btn');
        starBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.currentStarsFilter = btn.dataset.stars;
                starBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderCards();
                this.renderComparePanel();
            });
        });
        document.querySelector('.star-btn[data-stars="all"]')?.classList.add('active');
        
        const clearBtn = document.getElementById('clearCompareBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.selectedForCompare.clear();
                this.renderComparePanel();
                this.renderCards();
            });
        }
    }
    
    initEventListeners() {
        this.searchInput.addEventListener('input', (e) => {
            this.currentSearch = e.target.value;
            this.renderCards();
            this.renderComparePanel();
        });
        
        this.sphereContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.sphere-btn');
            if (btn) {
                this.currentSphere = btn.dataset.sphere;
                this.renderSphereButtons();
                this.renderCards();
                this.renderComparePanel();
                this.closeSidebarMobile();
            }
        });
        
        this.closeModalBtn.onclick = () => this.modal.style.display = "none";
        window.onclick = (e) => { if (e.target === this.modal) this.modal.style.display = "none"; };
        
        const themeToggle = document.getElementById('themeToggle');
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark');
            themeToggle.textContent = document.body.classList.contains('dark') ? '☀️ Светлая тема' : '🌙 Тёмная тема';
        });
        
        const menuToggle = document.getElementById('menuToggle');
        const sidebar = document.getElementById('sidebar');
        menuToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !menuToggle.contains(e.target) && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
            }
        });
    }
    
    closeSidebarMobile() {
        if (window.innerWidth <= 768) {
            document.getElementById('sidebar').classList.remove('open');
        }
    }
}
const API_URL = 'http://localhost:5000/api/v1/linktree';
const CACHE_KEY = 'actq_linktree_cache';
let appSettings = null;
let mapInitialized = false;

document.addEventListener("DOMContentLoaded", () => {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
        console.log("Affichage du cache...");
        renderApp(JSON.parse(cached));
    }

    chargerLinktree();
});

async function chargerLinktree() {
    try {
        const response = await fetch(API_URL);
        const json = await response.json();

        if (json.success) {
            localStorage.setItem(CACHE_KEY, JSON.stringify(json.data));
            renderApp(json.data);
            console.log("Données API synchronisées");
        }
    } catch (e) {
        console.error("Erreur API :", e);
    }
}

function renderApp(data) {
    appSettings = data.settings;

    document.querySelectorAll('.animate-pulse').forEach(el => {
        el.classList.remove('animate-pulse', 'bg-gray-200', 'bg-gray-300', 'dark:bg-gray-800');
    });

    updateHeader(data.settings);
    renderSocials(data.socials);
    renderLinks(data.links);
    renderCarousel(data.carousel);
    renderBottomBar(data.settings);
    if (appSettings.GPS_LAT && appSettings.GPS_LNG) {
        initMap(parseFloat(appSettings.GPS_LAT), parseFloat(appSettings.GPS_LNG));
    }
    verifierHorairesEpicerie();
    setTimeout(() => { if (window.lucide) lucide.createIcons(); }, 100);
}

function updateHeader(s) {
    const title = document.getElementById('title-text');
    const desc = document.getElementById('desc-text');

    title.textContent = s.LINKTREE_TITLE;
    title.classList.remove('h-8', 'w-40');

    desc.textContent = s.LINKTREE_DESC;
    desc.classList.remove('h-4', 'w-56');

    document.getElementById('address-text').textContent = s.LINKTREE_ADRESS;

    const logo = document.getElementById('logo-img');
    const banner = document.getElementById('banner-img');

    logo.src = 'assets/logo.png';
    logo.classList.replace('opacity-0', 'opacity-100');

    if (s.LINKTREE_LOGO_URL && !s.LINKTREE_LOGO_URL.includes('placeholder')) {
        logo.src = s.LINKTREE_LOGO_URL;
    }

    if (s.LINKTREE_BANNER_URL) {
        banner.src = s.LINKTREE_BANNER_URL;
        banner.classList.replace('opacity-0', 'opacity-100');
    }
}

function renderSocials(socials) {
    const container = document.getElementById('socials-container');
    if (!container) return;

    const hoverColors = {
        instagram: 'hover:text-[#e1306c]',
        facebook: 'hover:text-[#1877f2]',
        youtube: 'hover:text-[#ff0000]',
        tiktok: 'hover:text-[#00f2fe]'
    };

    container.innerHTML = socials.map((s, index) => `
        <a href="${s.url}" target="_blank" style="animation-delay: ${index * 75}ms" class="opacity-0 animate-fade-in-up w-14 h-14 flex items-center justify-center rounded-[1.2rem] bg-white dark:bg-apple-card-dark shadow-[0_4px_12px_rgb(0,0,0,0.05)] dark:shadow-[0_4px_12px_rgb(0,0,0,0.3)] border border-gray-200/60 dark:border-white/10 hover:scale-110 hover:-translate-y-1 transition-all ${hoverColors[s.icon_name.toLowerCase()] || ''}">
            <i class="fa-brands fa-${s.icon_name.toLowerCase()} text-2xl"></i>
        </a>
    `).join('');
}

function parserDateFr(dateStr) {
    if (!dateStr) return null;

    const moisFr = {
        'janvier': 0, 'février': 1, 'mars': 2, 'avril': 3, 'mai': 4, 'juin': 5,
        'juillet': 6, 'août': 7, 'septembre': 8, 'octobre': 9, 'novembre': 10, 'décembre': 11,
        'jan': 0, 'fév': 1, 'avr': 3, 'mai': 4, 'juin': 5, 'juil': 6, 'sept': 8, 'oct': 9, 'nov': 10, 'déc': 11
    };

    const cleanStr = dateStr.toLowerCase().trim();

    const match = cleanStr.match(/(\d+)\s+([a-zéû]+)/);

    if (match) {
        const jour = parseInt(match[1]);
        const moisNom = match[2];
        const moisIndex = moisFr[moisNom];

        if (moisIndex !== undefined) {
            const annee = new Date().getFullYear();
            let dateResult = new Date(annee, moisIndex, jour);

            if (new Date() - dateResult > 15778800000) {
                dateResult.setFullYear(annee + 1);
            }

            return dateResult;
        }
    }
    return null;
}

function renderLinks(links) {
    const container = document.getElementById('links-container');
    if (!container) return;

    const aujourdhui = new Date();
    aujourdhui.setHours(0, 0, 0, 0);

    let htmlFinal = "";

    links.forEach((l, index) => {
        const isEvent = l.icon_name === 'calendar-days' || l.color_theme === 'red';

        if (isEvent) {
            const dateEv = parserDateFr(l.subtitle);
            let badgeText = "Prochain rendez-vous";

            if (dateEv) {
                const diffJours = Math.ceil((dateEv - aujourdhui) / (1000 * 60 * 60 * 24));
                if (diffJours === 0) badgeText = "C'est aujourd'hui ! 🔥";
                else if (diffJours === 1) badgeText = "Demain";
                else if (diffJours < 7) badgeText = `Dans ${diffJours} jours`;
                else badgeText = `Dans ${Math.floor(diffJours / 7)} semaine${diffJours >= 14 ? 's' : ''}`;
            }

            htmlFinal += `
                <div class="flex justify-between items-end mb-3 px-2 mt-2">
                    <h2 class="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-[0.15em]">Événement à venir</h2>
                    <span class="text-[11px] font-black text-actq-red uppercase tracking-wider">${badgeText}</span>
                </div>
            `;

            const parts = l.subtitle.match(/(\d+)\s+([a-zéû]+)/i);
            const jour = parts ? parts[1] : "??";
            const mois = parts ? parts[2] : "Mois";

            htmlFinal += `
            <a href="${l.url}" style="animation-delay: ${index * 100}ms" class="opacity-0 animate-fade-in-up flex items-center p-4 bg-[#1a1a1a] rounded-[28px] mb-8 transition-all active:scale-[0.97] hover:scale-[1.02] hover:shadow-[0_8px_30px_rgb(227,10,23,0.15)] border border-white/5 shadow-xl relative overflow-hidden group">
                <div class="flex flex-col items-center justify-center w-[58px] h-[58px] bg-[#2a1114] rounded-[18px] mr-4 flex-shrink-0 text-[#ff3b30]">
                    <span class="text-[10px] font-black uppercase mb-[-3px]">${mois.substring(0, 4)}</span>
                    <span class="text-2xl font-black">${jour}</span>
                </div>
                <div class="flex-grow">
                    <h3 class="text-white font-bold text-[18px] tracking-tight">${l.title}</h3>
                    <p class="text-gray-400 text-[13px] font-medium opacity-80">${l.subtitle}</p>
                </div>
                <div class="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
                    <i data-lucide="chevron-right" class="text-white/40 w-5 h-5"></i>
                </div>
            </a>`;
        } else {
            htmlFinal += `
            <a href="${l.url}" style="animation-delay: ${index * 100}ms" class="opacity-0 animate-fade-in-up flex items-center p-4 bg-white dark:bg-apple-card-dark rounded-[24px] mb-3 shadow-[0_4px_20px_rgb(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.2)] border border-gray-200/60 dark:border-white/10 hover:scale-[1.02] active:scale-95 transition-all group">
                <div class="w-[50px] h-[50px] rounded-2xl bg-blue-50 dark:bg-blue-900/10 text-blue-600 flex items-center justify-center mr-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <i data-lucide="${l.icon_name}" class="w-5 h-5"></i>
                </div>
                <div class="flex-grow">
                    <h3 class="font-bold text-[16px]">${l.title}</h3>
                </div>
                <i data-lucide="chevron-right" class="text-gray-300 w-5 h-5"></i>
            </a>`;
        }
    });

    container.innerHTML = htmlFinal;
}

function renderBottomBar(s) {
    const container = document.getElementById('bottom-bar-container');
    if (!container) return;

    const hasDonation = s.LINKTREE_DONATION_URL && s.LINKTREE_DONATION_URL !== "#" && s.LINKTREE_DONATION_URL !== "";
    const emailHref = `mailto:${s.CONTACT_EMAIL || 'contact@actq.fr'}`;

    if (hasDonation) {
        container.innerHTML = `
            <a href="${emailHref}" class="w-[20%] h-[58px] flex items-center justify-center bg-gray-100/50 dark:bg-black/20 hover:bg-gray-200 dark:hover:bg-black/40 text-gray-800 dark:text-white rounded-full transition-all active:scale-90">
                <i data-lucide="mail" class="w-5 h-5"></i>
            </a>
            <a href="${s.LINKTREE_DONATION_URL}" target="_blank" class="w-[80%] flex justify-center items-center gap-2 py-4 bg-actq-red hover:bg-[#c90814] text-white rounded-full font-bold transition-transform active:scale-95 shadow-sm">
                Soutenir l'association ❤️
            </a>
        `;
    } else {
        container.innerHTML = `
            <a href="${emailHref}" class="w-full flex justify-center items-center gap-3 py-4 bg-apple-card-dark dark:bg-white text-white dark:text-black rounded-full font-bold transition-transform active:scale-[0.98] shadow-md">
                <i data-lucide="mail" class="w-5 h-5"></i>
                Nous contacter par e-mail
            </a>
        `;
    }
}

function initMap(lat, lng) {
    if (mapInitialized) return;
    const map = L.map('map', { zoomControl: false, attributionControl: false, scrollWheelZoom: false }).setView([lat, lng], 14);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png').addTo(map);
    const redIcon = L.divIcon({
        className: 'c-icon',
        html: `<div class="w-4 h-4 bg-actq-red border-2 border-white rounded-full shadow-md"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
    });
    L.marker([lat, lng], { icon: redIcon }).addTo(map);
    mapInitialized = true;
}

function verifierHorairesEpicerie() {
    if (!appSettings || !appSettings.EPICERIE_DATA) return;
    const dot = document.getElementById('epicerie-dot');
    const text = document.getElementById('epicerie-text');
    if (!dot || !text) return;

    try {
        const config = JSON.parse(appSettings.EPICERIE_DATA);
        const maintenant = new Date();
        const jour = maintenant.getDay();

        const heureMinutes = maintenant.getHours().toString().padStart(2, '0') + ':' +
            maintenant.getMinutes().toString().padStart(2, '0');

        let ouvert = false;
        let planningAujourdhui = "";

        if (config.slots && config.slots.length > 0) {
            const s = config.slots[0];
            planningAujourdhui = `${s.start} – ${s.end}`;

            if (!config.closed_days.includes(jour)) {
                if (heureMinutes >= s.start && heureMinutes < s.end) {
                    ouvert = true;
                }
            }
        }

        if (ouvert) {
            dot.className = "absolute top-6 right-6 w-3 h-3 rounded-full bg-green-500 border-2 border-white dark:border-apple-card-dark shadow-sm transition-colors duration-500";
            text.innerHTML = `<span class="text-green-600 dark:text-green-400 font-bold uppercase text-[10px] tracking-wider">Ouvert</span> • ${planningAujourdhui}`;
        } else {
            dot.className = "absolute top-6 right-6 w-3 h-3 rounded-full bg-red-500 border-2 border-white dark:border-apple-card-dark shadow-sm transition-colors duration-500";
            const raison = config.closed_days.includes(jour) ? "Fermé (Jour de repos)" : "Fermé actuellement";
            text.innerHTML = `<span class="text-red-500 font-bold uppercase text-[10px] tracking-wider">${raison}</span> • ${planningAujourdhui}`;
        }
    } catch (e) {
        console.error("Erreur horaires:", e);
    }
}

function renderCarousel(photos) {
    const container = document.getElementById('photo-carousel');
    if (!photos || photos.length === 0) return;
    document.getElementById('carousel-section').style.display = 'block';

    container.innerHTML = photos.map((p, index) => `
        <article style="animation-delay: ${index * 100 + 500}ms" class="opacity-0 animate-fade-in-up flex-shrink-0 w-[85%] h-48 rounded-[1.5rem] snap-center overflow-hidden border border-white/10 relative hover:scale-[1.02] transition-transform">
            <img src="${p.image_url}" class="absolute inset-0 w-full h-full object-cover">
            <div class="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
            <div class="absolute bottom-0 left-0 p-4">
                <h3 class="font-bold text-white text-lg">${p.title}</h3>
                <p class="text-white/80 text-sm">${p.subtitle}</p>
            </div>
        </article>`).join('');
}
// contact.html 진입 시 쿼리 파라미터(?product=atlas&ref=products)로
// 관심 제품 자동 선택 + 어느 페이지에서 왔는지를 폼에 반영
const productSelect = document.getElementById('product');
const referrerField = document.getElementById('referrer-page-field');

if (productSelect || referrerField) {
  const params = new URLSearchParams(window.location.search);
  const productParam = params.get('product');
  const refParam = params.get('ref');

  if (productSelect && productParam) {
    const hasOption = Array.from(productSelect.options).some((opt) => opt.value === productParam);
    if (hasOption) productSelect.value = productParam;
  }

  if (referrerField) {
    let refValue = refParam || document.referrer || '';
    // 제품 탭에서 넘어온 경우 어느 제품이었는지까지 레퍼러 값에 함께 반영 (예: products-atlas)
    if (productParam) refValue = refValue ? `${refValue}-${productParam}` : productParam;
    referrerField.value = refValue;
  }
}

const contactCtaBtn = document.getElementById('contact-cta-btn');

if (contactCtaBtn) {
  contactCtaBtn.addEventListener('click', function (e) {
    // 제품 탭 화면(products.html)에서 클릭한 경우, 현재 보고 있던 제품을 관심 제품으로 함께 전달
    // (브랜드별 스위처가 여러 개이므로 마지막으로 선택한 제품을 우선 사용)
    const activeTab = document.querySelector('.switcher-tab.active');
    const currentProduct = document.body.dataset.currentProduct || (activeTab && activeTab.dataset.target);
    if (currentProduct) {
      const url = new URL(contactCtaBtn.getAttribute('href'), window.location.href);
      url.searchParams.set('product', currentProduct);
      contactCtaBtn.setAttribute('href', url.pathname + url.search);
    }

    const destination = contactCtaBtn.getAttribute('href');
    if (typeof gtag !== 'function') return;

    e.preventDefault();
    let navigated = false;
    const goToDestination = function () {
      if (navigated) return;
      navigated = true;
      window.location.href = destination;
    };

    gtag('event', 'conversion', {
      'send_to': 'AW-16881807197/TfWDCMHMp-UcEN3e7_E-',
      'value': 1.0,
      'currency': 'KRW',
      'event_callback': goToDestination
    });
    // 전환 신호 전송이 지연되거나 실패해도 사용자가 계속 진행할 수 있도록 안전장치로 타임아웃을 둠
    setTimeout(goToDestination, 1000);
  });
}

const productSwitchers = document.querySelectorAll('.product-switcher');

if (productSwitchers.length) {
  // 현재 활성 탭이 얼마나 오래 보여졌는지 추적 (탭 전환 시 / 페이지 이탈 시 전송)
  const initialTab = document.querySelector('.switcher-tab.active');
  let activeProduct = initialTab ? initialTab.dataset.target : null;
  let activeSince = Date.now();

  const sendEngagement = () => {
    if (!activeProduct || typeof gtag !== 'function') return;
    gtag('event', 'product_tab_engagement', {
      product: activeProduct,
      engagement_time_msec: Date.now() - activeSince
    });
  };

  // 브랜드별 스위처(Aeva / MicroVision)는 각자의 탭·본문·이미지만 전환
  const activateTab = (tab) => {
    const switcher = tab.closest('.product-switcher');
    const target = tab.dataset.target;

    switcher.querySelectorAll('.switcher-tab').forEach((t) => t.classList.toggle('active', t === tab));
    switcher.querySelectorAll('.switcher-item').forEach((item) => item.classList.toggle('active', item.dataset.item === target));
    switcher.querySelectorAll('.switcher-media-item').forEach((el) => el.classList.toggle('active', el.dataset.item === target));

    activeProduct = target;
    activeSince = Date.now();
    document.body.dataset.currentProduct = target;
  };

  productSwitchers.forEach((switcher) => {
    switcher.querySelectorAll('.switcher-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.target;
        if (target === activeProduct) return;

        sendEngagement();
        if (typeof gtag === 'function') {
          gtag('event', 'select_product', { product: target });
        }
        activateTab(tab);
      });
    });
  });

  // 상단 Products 메뉴에서 제품을 고르고 들어온 경우(products.html#atlas-ultra,
  // products-microvision.html#iris) 해당 제품 탭을 선택된 상태로 연다.
  // 같은 페이지 안에서 메뉴를 누른 경우(fromMenu)에만 탭 위치로 스크롤
  const openProductFromHash = (fromMenu) => {
    const target = decodeURIComponent(window.location.hash.slice(1));
    if (!target) return;
    const tab = document.querySelector(`.switcher-tab[data-target="${CSS.escape(target)}"]`);
    if (!tab) return;

    if (target !== activeProduct) {
      sendEngagement();
      activateTab(tab);
    }
    if (typeof gtag === 'function') {
      gtag('event', 'select_product', { product: target, method: 'nav_menu' });
    }
    if (fromMenu) {
      tab.closest('.product-switcher').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  openProductFromHash(false);

  // products.html 안에서 메뉴를 다시 누른 경우(같은 해시 포함)에도 탭이 바뀌도록 직접 처리
  document.querySelectorAll('.nav-submenu a').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (link.origin !== window.location.origin || link.pathname !== window.location.pathname) return;
      e.preventDefault();
      history.replaceState(null, '', link.hash);
      document.getElementById('nav')?.classList.remove('open');
      link.closest('.nav-dropdown')?.classList.remove('open');
      link.blur();
      openProductFromHash(true);
    });
  });

  // 탭을 바꾸지 않고 페이지를 떠나는 경우에도 마지막 체류 시간을 전송
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') sendEngagement();
  });
}

// 제품군 모델 사진 자동 전환 (MOVIA™ L → Pro → Air). 마우스를 올리면 잠시 멈춤
document.querySelectorAll('.media-rotator').forEach((rotator) => {
  const images = rotator.querySelectorAll('img');
  const caption = rotator.querySelector('.media-caption');
  if (images.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let index = 0;
  let paused = false;
  rotator.closest('.switcher-media').addEventListener('mouseenter', () => { paused = true; });
  rotator.closest('.switcher-media').addEventListener('mouseleave', () => { paused = false; });

  setInterval(() => {
    if (paused || !rotator.classList.contains('active')) return;
    images[index].classList.remove('is-on');
    index = (index + 1) % images.length;
    images[index].classList.add('is-on');
    if (caption) caption.textContent = images[index].dataset.caption;
  }, 3000);
});

// 상단 Products 드롭다운: ▾ 버튼으로 펼침/접힘 (모바일은 이 버튼으로만 열림, 데스크톱은 hover로도 열림)
document.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
  const toggle = dropdown.querySelector('.nav-sub-toggle');
  if (!toggle) return;

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = dropdown.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('click', (e) => {
    if (dropdown.contains(e.target) || !dropdown.classList.contains('open')) return;
    dropdown.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  });
});

// Media / Features 페이지의 브랜드 탭 (Aeva | MicroVision)
// media.html#microvision 처럼 해시로 바로 열 수 있고, 탭을 누르면 주소의 해시도 바뀐다
const brandTabs = document.querySelectorAll('.brand-tab');

if (brandTabs.length) {
  const brandPanels = document.querySelectorAll('.brand-panel');

  const showBrand = (brand) => {
    const exists = Array.from(brandTabs).some((tab) => tab.dataset.brand === brand);
    if (!exists) return false;
    brandTabs.forEach((tab) => {
      const on = tab.dataset.brand === brand;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', String(on));
    });
    brandPanels.forEach((panel) => {
      const on = panel.dataset.brand === brand;
      panel.classList.toggle('active', on);
      panel.hidden = !on;
    });
    return true;
  };

  brandTabs.forEach((tab) => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      const brand = tab.dataset.brand;
      if (tab.classList.contains('active')) return;
      showBrand(brand);
      history.replaceState(null, '', `#${brand}`);
      if (typeof gtag === 'function') {
        gtag('event', 'select_brand', { brand, page: window.location.pathname });
      }
    });
  });

  const showBrandFromHash = () => showBrand(decodeURIComponent(window.location.hash.slice(1)));
  showBrandFromHash();
  window.addEventListener('hashchange', showBrandFromHash);
}

// 폼은 Netlify가 처리하도록 네이티브 POST로 제출한다.
// (AJAX 제출은 Netlify reCAPTCHA와 호환되지 않아 제거함 — 제출 성공 시
//  action="/thanks.html"로 리다이렉트되고 전환 이벤트는 thanks.html 로드 시 발생)

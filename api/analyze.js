export default async function handler(req, res){

  if(req.method !== 'POST'){
    return res.status(405).json({error:'method not allowed'});
  }

  const { url } = req.body;
  if(!url){
    return res.status(400).json({error:'no url'});
  }

  try{
    // HTML 가져오기
    const htmlRes = await fetch(url);
    const html = await htmlRes.text();

    // 🔥 script / style 제거
    let cleaned = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ');

    // 태그 제거
    let text = cleaned.replace(/<[^>]*>/g, ' ');

    // 공백 정리
    text = text.replace(/\s+/g, ' ').trim().slice(0, 5000);

    // 🔥 키워드 필터링
    let words = text
      .split(' ')
      .filter(w => 
        w.length >= 2 &&
        !w.match(/^[0-9]+$/) &&
        !w.includes('http') &&
        !w.includes('function') &&
        !w.includes('var')
      );

    // 중복 제거
    words = [...new Set(words)];

    // 대표 키워드
    const main = words.slice(0, 5);

    // 네이버 API 호출
    let eff = main;

    try{
      const apiRes = await fetch('https://api.naver.com/keywordstool', {
        method:'POST',
        headers:{
          'X-API-KEY': process.env.NAVER_API_KEY,
          'X-API-SECRET': process.env.NAVER_SECRET_KEY
        },
        body: JSON.stringify({keywords: main})
      });

      const apiData = await apiRes.json();
      if(apiData && apiData.keywords){
        eff = apiData.keywords;
      }

    }catch(e){
      // API 실패 시 기본값 유지
    }

    // 광고 노출 탐지 (단순 개선)
    const ads = html.includes('ad') || html.includes('광고') 
      ? '노출 가능성 있음'
      : '확인 안됨';

    return res.status(200).json({
      main,
      eff,
      all: words,
      ads
    });

  }catch(e){
    return res.status(500).json({error:'server error'});
  }
}

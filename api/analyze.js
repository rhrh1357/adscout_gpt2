// /api/analyze.js (Vercel 서버 함수)

export default async function handler(req, res){

  // POST 요청만 허용
  if(req.method !== 'POST'){
    return res.status(405).json({error:'method not allowed'});
  }

  const { url } = req.body;
  if(!url){
    return res.status(400).json({error:'no url'});
  }

  try{
    // HTML 가져오기 (CORS 우회)
    const htmlRes = await fetch(url);
    const html = await htmlRes.text();

    // 간단 텍스트 추출
    const text = html.replace(/<[^>]*>/g,' ').slice(0,5000);

    // 키워드 추출 (기본 분리)
    let words = text.split(/\s+/).filter(w => w.length > 2);

    // 중복 제거
    words = [...new Set(words)];

    // 대표 키워드
    const main = words.slice(0,5);

    // 네이버 API 호출
    const apiRes = await fetch('https://api.naver.com/keywordstool', {
      method:'POST',
      headers:{
        'X-API-KEY': process.env.NAVER_API_KEY,
        'X-API-SECRET': process.env.NAVER_SECRET_KEY
      },
      body: JSON.stringify({keywords: main})
    });

    let apiData = {};
    try{
      apiData = await apiRes.json();
    }catch(e){}

    const eff = apiData.keywords || main;

    // 광고 노출 탐지 (단순)
    const ads = html.includes('ad') ? '노출 가능성 있음' : '확인 안됨';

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
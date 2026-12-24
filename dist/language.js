// 地址里写明的 lang 优先（分享链接、存档页返回）；没写时沿用上次按语言键的选择。
const key='eclipse.moonlit.language'
export function wantsEnglish(params=new URLSearchParams(location.search)){
  if(params.has('lang'))return params.get('lang')==='en'
  try{return localStorage.getItem(key)==='en'}catch{return false}
}
export function rememberLanguage(english){
  try{localStorage.setItem(key,english?'en':'zh')}catch{}
  // 切换模式后地址常带 lang=en。跟着改，否则刷新会退回旧语言。
  const url=new URL(location.href)
  if(english)url.searchParams.set('lang','en')
  else url.searchParams.delete('lang')
  try{if(url.href!==location.href)history.replaceState(history.state,'',url)}catch{}
}

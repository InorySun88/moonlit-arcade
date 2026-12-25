// 地址里写明的 lang 优先（分享链接、存档页返回）；没写时沿用上次按语言键的选择。
const key='eclipse.moonlit.language'
export function wantsEnglish(params=new URLSearchParams(location.search)){
  if(params.has('lang'))return params.get('lang')==='en'
  try{return localStorage.getItem(key)==='en'}catch{return false}
}
// Navigation carries an explicit share-link override; a plain link still follows the saved preference.
export function campaignQuery(mode,params){
  const q=new URLSearchParams()
  if(mode==='challenge')q.set('mode',mode)
  if(params.has('lang'))q.set('lang',params.get('lang'))
  return q
}
export function rememberLanguage(english,params){
  const code=english?'en':'zh'
  let link=code
  try{
    localStorage.setItem(key,code)
    if(!english)link=null // A successful Chinese choice can use the default, clean URL.
  }catch{} // If writes are blocked, keep the explicit choice in the URL on either language.
  const url=new URL(location.href)
  for(const q of [params,url.searchParams]){
    if(link===null)q.delete('lang')
    else q.set('lang',link)
  }
  try{if(url.href!==location.href)history.replaceState(history.state,'',url)}catch{}
}

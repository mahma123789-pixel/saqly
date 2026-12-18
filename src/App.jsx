import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
const ThreeLogo = lazy(() => import('./components/ThreeLogo.jsx'))
import { canCreatePost, canEditOwnPost, canModeratePost, isAdmin } from './services/postPermissions.js'
import { appUser, deletePost, hasSupabase, insertPost, loadPosts, loadProfile, saveProfileName, supabase, updatePost } from './services/supabase.js'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'

const money = n => n === 0 ? 'Free' : `${Number(n).toLocaleString('en-US')} EGP`
const read = (key, fallback) => { try { const value=localStorage.getItem(key); return value ? JSON.parse(value) : fallback } catch { return fallback } }
function compressImage(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const image=new Image();image.onerror=reject;image.onload=()=>{const scale=Math.min(1,1280/Math.max(image.width,image.height));const canvas=document.createElement('canvas');canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',0.76))};image.src=reader.result};reader.readAsDataURL(file)})}
function useStore(){
  const [posts,setPostsState]=useState([])
  const [users,setUsers]=useState([])
  const [user,setUser]=useState(null)
  const [reports,setReports]=useState(()=>read('swaply_v2_reports',[]))
  const [backendStatus,setBackendStatus]=useState(hasSupabase?'loading':'missing')
  useEffect(()=>{
    let cancelled=false
    if(!supabase)return ()=>{cancelled=true}
    Promise.all([supabase.auth.getSession(),loadPosts()]).then(async ([sessionResult,remotePosts])=>{
      if(cancelled)return
      const session=sessionResult.data.session
      const profile=session?.user ? await loadProfile(session.user.id) : null
      if(session)setUser(appUser(session,profile))
      setPostsState(remotePosts)
      setBackendStatus('connected')
    }).catch(()=>{ if(!cancelled)setBackendStatus('error') })
    const authListener=supabase.auth.onAuthStateChange(async (_event,session)=>{
      if(!session){setUser(null);return}
      const profile=await loadProfile(session.user.id)
      setUser(appUser(session,profile))
    })
    return ()=>{cancelled=true;authListener.data.subscription.unsubscribe()}
  },[])
  const setPosts=nextOrUpdater=>{
    setPostsState(current=>{
      const next=typeof nextOrUpdater==='function'?nextOrUpdater(current):nextOrUpdater
      if(supabase && user){
        const before=new Map(current.map(post=>[String(post.id),post]))
        const after=new Map(next.map(post=>[String(post.id),post]))
        next.forEach(post=>{const previous=before.get(String(post.id));if(!previous){insertPost(post,user).then(saved=>setPostsState(items=>items.map(item=>item.id===post.id?saved:item))).catch(console.error)}else if(JSON.stringify(previous)!==JSON.stringify(post)){updatePost(post.id,post).catch(console.error)}})
        current.forEach(post=>{if(!after.has(String(post.id)))deletePost(post.id).catch(console.error)})
      }
      return next
    })
  }
  return {posts,setPosts,users,setUsers,user,setUser,reports,setReports,backendStatus}
}
function App(){
 const store=useStore()
 return <StoreContext.Provider value={store}><Routes>
  <Route path="/login" element={<AuthEntry/>}/><Route path="/register" element={<AuthEntry/>}/>
  <Route element={<Protected><AppShell/></Protected>}>
   <Route index element={<HomePage/>}/><Route path="/explore" element={<ExplorePage/>}/><Route path="/post/:id" element={<PostPage/>}/><Route path="/create" element={<MemberOnly><CreatePage/></MemberOnly>}/><Route path="/edit/:id" element={<MemberOnly><CreatePage edit/></MemberOnly>}/><Route path="/my-posts" element={<MemberOnly><MyPostsPage/></MemberOnly>}/><Route path="/profile" element={<ProfilePage/>}/><Route path="/admin" element={<AdminGuard><AdminPage/></AdminGuard>}/>
  </Route>
  <Route path="*" element={<Navigate to="/login" replace/>}/>
 </Routes></StoreContext.Provider>
}
import { createContext, useContext } from 'react'
const StoreContext=createContext(null)
const useApp=()=>useContext(StoreContext)
function Protected({children}){const {user}=useApp();return user?children:<Navigate to="/login" replace/>}
function AdminGuard({children}){const {user}=useApp();return user?.role==='admin'?children:<Navigate to="/" replace/>}
function MemberOnly({children}){const {user}=useApp();return isAdmin(user)?<Navigate to="/admin" replace/>:children}
function Icon({name,size=19}){const paths={search:<><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,plus:<path d="M12 5v14M5 12h14"/>,heart:<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,chat:<><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/></>,user:<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,grid:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></>,logout:<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></>,arrow:<path d="m9 18 6-6-6-6"/>,filter:<><path d="M4 7h16M7 12h10m-7 5h4"/></>,camera:<><path d="M14 4h-4L8 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-4z"/><circle cx="12" cy="13" r="3"/></>,shield:<><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/></>,menu:<><path d="M4 6h16M4 12h16M4 18h16"/></>,bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>};return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.grid}</svg>}
function Avatar({name='Swaply User',size='md'}){return <span className={`avatar avatar-${size}`}>{name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase()}</span>}
function LogoMark({className=''}){return <Suspense fallback={<span className={`three-logo three-logo-fallback-shell ${className}`} role="img" aria-label="Swaply 3D logo"><span className="three-logo-fallback">S</span></span>}><ThreeLogo className={className}/></Suspense>}
function AppShell(){const {user,setUser}=useApp();const [mobile,setMobile]=useState(false);return <div className="app-shell"><header className="topbar"><div className="topbar-inner"><Link to="/" className="brand"><LogoMark className="site-brand-logo"/><span>swaply</span></Link><nav className={mobile?'main-nav open':'main-nav'}><NavLink to="/" end>Home</NavLink><NavLink to="/explore">Explore</NavLink>{user&&user.role!=='admin'&&<NavLink to="/my-posts">My posts</NavLink>}{user?.role==='admin'&&<NavLink to="/admin">Admin</NavLink>}</nav><div className="top-actions"><Link to="/explore" className="icon-btn search-top" aria-label="Search"><Icon name="search"/></Link>{user?<>{user.role!=='admin'&&<Link to="/create" className="button button-primary button-small"><Icon name="plus" size={16}/> Create post</Link>}<Link to="/profile" className="user-chip"><Avatar name={user.name}/><span>{user.name.split(' ')[0]}</span></Link><button className="icon-btn" title="Sign out" onClick={async()=>{await supabase?.auth.signOut();setUser(null)}}><Icon name="logout"/></button></>:<><Link to="/login" className="button button-ghost button-small">Log in</Link><Link to="/register" className="button button-primary button-small">Join Swaply</Link></>}<button className="icon-btn mobile-menu" onClick={()=>setMobile(!mobile)}><Icon name="menu"/></button></div></div></header><main><Outlet/></main><Footer/></div>}
import { Outlet } from 'react-router-dom'
function Footer(){return <footer className="footer"><div className="footer-inner"><Link to="/" className="brand"><LogoMark className="site-brand-logo"/><span>swaply</span></Link><span>Discover • Share • Connect</span><span>© 2026 Swaply. Made for sharing.</span></div></footer>}
function PageHeading({eyebrow,title,subtitle,action}){return <div className="page-heading"><div>{eyebrow&&<div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>}
function HomePage(){
 const {posts,user}=useApp();
 const latest=posts.filter(p=>p.status==='active').slice(0,4);
 return <>
  <section className="home-intro">
   <div className="home-intro-copy">
    <span className="home-kicker"><i/> YOUR COMMUNITY. YOUR NEXT GOOD FIND.</span>
    <h1>One person's<br/><em>unused</em> is another's<br/><span>new favourite.</span></h1>
    <p>Swaply brings people together to pass useful things on. Discover something you need, or give something you love a fresh start.</p>
    <div className="home-intro-actions"><Link to="/explore" className="button button-primary">Explore the community <Icon name="arrow" size={17}/></Link>{user?.role!=='admin'&&<Link to="/create" className="home-create-link"><span>＋</span> Share an item</Link>}</div>
    <div className="home-community-note"><div className="home-note-avatars"><Avatar name="Mona Ali"/><Avatar name="Omar Samy"/><Avatar name="Lina Noor"/></div><span><b>Good things travel.</b><small>Every listing starts a new story.</small></span></div>
   </div>
   <div className="home-collage">
    <div className="home-collage-main"><img src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?w=1000&q=85" alt="A bright, welcoming living space"/><span className="collage-label">Make room for good things</span></div>
    <div className="home-collage-small home-collage-top"><img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=85" alt="Headphones ready for a new owner"/><b>Tech finds</b></div>
    <div className="home-collage-small home-collage-bottom"><img src="https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=500&q=85" alt="Books ready to be shared"/><b>Stories to share</b></div>
    <span className="home-orbit">SWAP<br/>GOOD<br/>THINGS <i>✳</i></span>
   </div>
  </section>
  <section className="home-category-strip"><div><span className="eyebrow">A LITTLE BIT OF EVERYTHING</span><h2>Find your kind of good.</h2></div><div className="home-category-pills">{['Electronics','Home & Living','Fashion','Sports','Books','Other'].map((c,i)=><Link key={c} to={`/explore?category=${encodeURIComponent(c)}`}><span>{['⌘','⌂','✳','↗','▤','✦'][i]}</span>{c}<Icon name="arrow" size={14}/></Link>)}</div></section>
  <section className="content-section listings-section home-latest"><div className="section-top"><div><div className="eyebrow">FRESH FROM THE COMMUNITY</div><h2>Recently shared</h2><p className="section-sub">Real listings from people in the Swaply community.</p></div><Link to="/explore" className="button button-outline">Explore all posts <Icon name="arrow" size={16}/></Link></div><div className="product-grid">{latest.map(p=><ProductCard key={p.id} post={p}/>)}</div>{latest.length===0&&<div className="community-empty"><span>✳</span><h3>It's quiet here — let's change that.</h3><p>No listings yet. Share your first item and start the community.</p>{user?.role==='admin'?<Link to="/admin" className="button button-primary">Open admin dashboard <Icon name="arrow" size={16}/></Link>:<Link to="/create" className="button button-primary">Create the first post <Icon name="arrow" size={16}/></Link>}</div>}</section>
  <section className="home-bottom-cta"><div><span className="eyebrow">READY TO PASS IT ON?</span><h2>Your next good find<br/>could start with you.</h2></div><Link to={user?.role==='admin'?'/admin':'/create'} className="button button-white">{user?.role==='admin'?'Open admin dashboard':'Share something good'} <Icon name="arrow" size={17}/></Link><span className="home-cta-spark">✳</span></section>
 </>
}
function ProductCard({post}){const {posts,setPosts}=useApp();const [liked,setLiked]=useState(false);const img=post.images?.[0];return <article className="product-card"><Link to={`/post/${post.id}`} className="product-image">{img?<img src={img} alt={post.title}/>:<div className="image-placeholder">Swaply</div>}<span className={`price-tag ${post.free?'free':''}`}>{money(post.free?0:post.price)}</span><button className={`like-btn ${liked?'liked':''}`} aria-label="Like post" onClick={e=>{e.preventDefault();setLiked(!liked);setPosts(posts.map(p=>p.id===post.id?{...p,likes:Math.max(0,p.likes+(liked?-1:1))}:p))}}><Icon name="heart" size={17}/></button></Link><div className="product-info"><div className="product-meta"><span>{post.category}</span><span>·</span><span>{post.date}</span></div><Link to={`/post/${post.id}`} className="product-title">{post.title}</Link><div className="product-location">⌖ &nbsp;{post.location}</div><div className="product-seller"><Avatar name={post.seller} size="sm"/><span>{post.seller}</span><span className="seller-spacer"/><span className="comment-count"><Icon name="chat" size={14}/> {post.comments?.length||0}</span></div></div></article>}
function ExplorePage(){const {posts,user}=useApp();const [query,setQuery]=useState(new URLSearchParams(location.search).get('q')||'');const [category,setCategory]=useState(new URLSearchParams(location.search).get('category')||'All categories');const [kind,setKind]=useState('All');const [sort,setSort]=useState('Newest first');const filtered=useMemo(()=>posts.filter(p=>p.status==='active'&&(category==='All categories'||p.category===category)&&(kind==='All'||(kind==='Free'?p.free:!p.free))&&(p.title+' '+p.description+' '+p.location).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==='Price: low to high'?a.price-b.price:0),[posts,query,category,kind,sort]);return <div className="content-section explore-page"><PageHeading eyebrow="THE SWAPLY MARKETPLACE" title="Find something good." subtitle="Every item deserves another story. See what's being shared around you." action={user?.role==='admin'?null:<Link to="/create" className="button button-primary"><Icon name="plus"/> Share an item</Link>}/><div className="explore-toolbar"><label className="search-field"><Icon name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search items, categories, locations..."/></label><label className="select-field"><Icon name="filter"/><select value={category} onChange={e=>setCategory(e.target.value)}>{['All categories','Electronics','Home & Living','Fashion','Sports','Books','Other'].map(x=><option key={x}>{x}</option>)}</select></label><select className="sort-select" value={sort} onChange={e=>setSort(e.target.value)}><option>Newest first</option><option>Price: low to high</option></select></div><div className="filter-pills">{['All','For sale','Free'].map(x=><button key={x} className={kind===x?'active':''} onClick={()=>setKind(x)}>{x}</button>)}</div><div className="results-line"><b>{filtered.length} items</b><span>Shared by your community</span></div>{filtered.length?<div className="product-grid">{filtered.map(p=><ProductCard key={p.id} post={p}/>)}</div>:<EmptyState title="No items found" text="Try another search or category. Your next great find might be one click away." action={<button className="button button-outline" onClick={()=>{setQuery('');setCategory('All categories');setKind('All')}}>Clear filters</button>}/>}</div>}
function PostPage(){const {id}=useParams();const {posts,setPosts,user,setReports}=useApp();const post=posts.find(p=>p.id===id);const [comment,setComment]=useState('');const [reply,setReply]=useState({});const [showReport,setShowReport]=useState(false);if(!post)return <div className="content-section"><EmptyState title="This post is unavailable" text="It may have been removed or is no longer active." action={<Link className="button button-primary" to="/explore">Back to explore</Link>}/></div>;const updateComments=fn=>setPosts(posts.map(p=>p.id===id?{...p,comments:fn(p.comments||[])}:p));return <div className="content-section detail-page"><Link to="/explore" className="back-link">← Back to marketplace</Link><div className="detail-grid"><div className="detail-photo detail-gallery">{post.images?.length?post.images.map((src,i)=><img key={i} src={src} alt={`${post.title} photo ${i+1}`}/>):<div className="image-placeholder">Swaply</div>}</div><div className="detail-info"><div className="product-meta">{post.category} <span>·</span> {post.date}</div><h1>{post.title}</h1><div className="detail-price">{money(post.free?0:post.price)}</div><div className="detail-location">⌖ &nbsp;{post.location} <span>·</span> {post.condition}</div><div className="seller-box"><Avatar name={post.seller}/><div><b>{post.seller}</b><small>Swaply community member</small></div><span className="verified-dot">✓</span></div><h3>About this item</h3><p className="description">{post.description}</p><div className="detail-actions"><button className="button button-primary" onClick={()=>document.getElementById('comments').scrollIntoView({behavior:'smooth'})}><Icon name="chat"/> Contact through comments</button><button className="button button-outline" onClick={()=>setShowReport(!showReport)}>Report post</button></div>{showReport&&<div className="report-box"><b>Report this post</b><select id="report-reason"><option>Misleading information</option><option>Inappropriate content</option><option>Spam</option><option>Other</option></select><button className="button button-small button-primary" onClick={()=>{setReports(r=>[...r,{id:'r'+Date.now(),postId:id,title:post.title,reason:document.getElementById('report-reason').value,status:'open'}]);setShowReport(false);alert('Report submitted for review.')}}>Submit report</button></div>}</div></div><section className="comments-section" id="comments"><div className="section-top"><div><div className="eyebrow">COMMUNITY CONVERSATION</div><h2>Comments & questions <span className="muted-count">({post.comments?.length||0})</span></h2></div></div>{user?<form className="comment-form" onSubmit={e=>{e.preventDefault();if(!comment.trim())return;updateComments(c=>[...c,{id:'c'+Date.now(),name:user.name,text:comment.trim(),replies:[]}]);setComment('')}}><Avatar name={user.name}/><input value={comment} onChange={e=>setComment(e.target.value)} placeholder="Ask a question or leave a comment..."/><button className="button button-primary button-small">Post</button></form>:<div className="login-nudge">Want to join the conversation? <Link to="/login">Log in</Link> or <Link to="/register">create an account</Link>.</div>}{(post.comments||[]).length===0?<p className="empty-comments">No comments yet. Be the first to start a conversation.</p>:(post.comments||[]).map(c=><div className="comment" key={c.id}><Avatar name={c.name}/><div className="comment-body"><b>{c.name}</b><p>{c.text}</p><button className="reply-link" onClick={()=>setReply({...reply,[c.id]:reply[c.id]===undefined?'':undefined})}>Reply</button>{reply[c.id]!==undefined&&<form className="reply-form" onSubmit={e=>{e.preventDefault();if(!reply[c.id]?.trim())return;updateComments(all=>all.map(x=>x.id===c.id?{...x,replies:[...(x.replies||[]),{id:'r'+Date.now(),name:user?.name||'Guest',text:reply[c.id]}]}:x));setReply({...reply,[c.id]:undefined})}}><input value={reply[c.id]||''} onChange={e=>setReply({...reply,[c.id]:e.target.value})} placeholder="Write a reply..."/><button className="button button-small button-primary">Reply</button></form>}{(c.replies||[]).map(r=><div className="nested-reply" key={r.id}><Avatar name={r.name} size="sm"/><div><b>{r.name}</b><p>{r.text}</p></div></div>)}</div></div>)}</section></div>}
function CreatePage({edit=false}){const {id}=useParams();const {posts,setPosts,user}=useApp();const navigate=useNavigate();const old=posts.find(p=>p.id===id);const [title,setTitle]=useState(old?.title||'');const [category,setCategory]=useState(old?.category||'Electronics');const [price,setPrice]=useState(old?.price??'');const [free,setFree]=useState(old?.free||false);const [condition,setCondition]=useState(old?.condition||'Good');const [locationText,setLocationText]=useState(old?.location||'');const [description,setDescription]=useState(old?.description||'');const [images,setImages]=useState(old?.images||[]);const [error,setError]=useState('');if(edit&&!canEditOwnPost(user,old))return <Navigate to="/my-posts" replace/>;const onFile=e=>{const files=Array.from(e.target.files||[]);if(!files.length)return;if(files.some(f=>f.size>5*1024*1024)){setError('Each image must be smaller than 5MB.');return}if(images.length+files.length>5){setError('You can add up to 5 photos.');return}Promise.all(files.map(compressImage)).then(data=>{setImages(current=>[...current,...data]);setError('')}).catch(()=>setError('Could not read one of the selected images.'))};const submit=e=>{e.preventDefault();if(!canCreatePost(user)){setError('Admins cannot create or edit posts through the member form. Use the admin moderation tools instead.');return}if(!title.trim()||!locationText.trim()||!description.trim()||(!free&&price==='')){setError('Please complete all required fields.');return}const data={title,category,price:free?0:Number(price),free,condition,location:locationText,description,images,ownerId:user.id,ownerRole:user.role,seller:user.name,initials:user.name.split(' ').map(x=>x[0]).join(''),date:edit?old.date:'Just now',status:old?.status||'active'};if(edit&&old)setPosts(posts.map(p=>p.id===id?{...p,...data}:p));else setPosts([{...data,id:'p'+Date.now(),likes:0,comments:[]},...posts]);navigate('/my-posts')};return <div className="content-section form-page"><Link to="/my-posts" className="back-link">← Back to my posts</Link><PageHeading eyebrow={edit?'UPDATE YOUR LISTING':'GIVE YOUR ITEM A NEW STORY'} title={edit?'Edit your post':'Share something good'} subtitle="A few details help the right person find what you're sharing."/><form className="listing-form" onSubmit={submit}><div className="form-main"><label className="field-label">Post title <span>*</span><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Vintage camera in great condition" maxLength={90}/></label><div className="form-row"><label className="field-label">Category <select value={category} onChange={e=>setCategory(e.target.value)}>{['Electronics','Home & Living','Fashion','Sports','Books','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field-label">Condition <select value={condition} onChange={e=>setCondition(e.target.value)}>{['New','Like new','Good','Fair'].map(x=><option key={x}>{x}</option>)}</select></label></div><label className="field-label">Description <textarea rows="5" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Tell people a little about the item, its condition, and why you're sharing it..." maxLength={1200}/><small>Be honest and include anything a new owner should know.</small></label><div className="price-field"><div className="field-label">Your price</div><div className="price-input-wrap"><span>EGP</span><input type="number" min="0" value={price} disabled={free} onChange={e=>setPrice(e.target.value)} placeholder="Enter amount"/></div><label className="check-line"><input type="checkbox" checked={free} onChange={e=>setFree(e.target.checked)}/> I'm giving this away for free</label></div><label className="field-label">Location <span>*</span><input value={locationText} onChange={e=>setLocationText(e.target.value)} placeholder="e.g. Nasr City, Cairo"/></label><div className="form-note">✳ &nbsp; Your price is set by you. Choose free if you'd like to give this item away.</div></div><aside className="form-side"><div className="field-label">Item photo</div><label className="upload-box">{images.length?<div className="upload-previews">{images.map((src,i)=><img key={i} src={src} alt={`Preview ${i+1}`}/>)}</div>:<><span className="upload-icon"><Icon name="camera" size={25}/></span><b>Add up to 5 photos</b><small>JPG or PNG · up to 5MB each</small></>}<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={onFile}/></label><p className="upload-help">A clear photo helps your item stand out. Image selection here is a local preview; real upload will be connected to your backend.</p>{error&&<p className="form-error">{error}</p>}<button className="button button-primary submit-listing">{edit?'Save changes':'Publish post'} <Icon name="arrow" size={16}/></button><p className="form-terms">By publishing, you agree to keep Swaply welcoming and honest.</p></aside></form></div>}
function MyPostsPage(){const {posts,setPosts,user}=useApp();const mine=posts.filter(p=>p.ownerId?p.ownerId===user.id:p.seller===user.name);return <div className="content-section"><PageHeading eyebrow="YOUR CORNER OF SWAPLY" title="My posts" subtitle="Keep track of the things you've shared." action={<Link to="/create" className="button button-primary"><Icon name="plus"/> New post</Link>}/>{mine.length?<div className="manage-list">{mine.map(p=><div className="manage-row" key={p.id}><img src={p.images?.[0]} alt=""/><div className="manage-details"><b>{p.title}</b><span>{money(p.free?0:p.price)} · {p.date}</span></div><span className="status-pill">{p.status}</span><Link to={`/edit/${p.id}`} className="button button-outline button-small">Edit</Link><button className="button button-danger button-small" onClick={()=>{if(confirm('Delete this post?'))setPosts(posts.filter(x=>x.id!==p.id))}}>Delete</button></div>)}</div>:<EmptyState title="Nothing shared yet" text="Your first post could be exactly what someone is looking for." action={<Link to="/create" className="button button-primary">Create a post</Link>}/>}</div>}
function ProfilePage(){
 const {user,setUser,posts,setPosts,users,setUsers}=useApp();
 const [name,setName]=useState(user.name);
 const [saved,setSaved]=useState(false);
 const [saving,setSaving]=useState(false);
 const [saveError,setSaveError]=useState('');
 const myPosts=posts.filter(p=>p.ownerId?p.ownerId===user.id:p.seller===user.name);
 const activePosts=myPosts.filter(p=>p.status!=='hidden');
 const firstName=(user.name||'').trim().split(/\s+/)[0]||'there';
 const joined=user.joined||'Today';
 const saveProfile=async e=>{
  e.preventDefault();
  const nextName=name.trim();
  if(!nextName){setSaveError('Please enter a display name.');return}
  setSaving(true);
  setSaved(false);
  setSaveError('');
  try{
   await saveProfileName(user.id,nextName);
   setUser({...user,name:nextName});
   setUsers(users.map(u=>u.id===user.id?{...u,name:nextName}:u));
   setPosts(posts.map(p=>(p.ownerId?p.ownerId===user.id:p.seller===user.name)?{...p,seller:nextName}:p));
   setName(nextName);
   setSaved(true);
   setTimeout(()=>setSaved(false),3000);
  }catch(error){
   setSaveError(error?.message||'We could not save your profile. Please try again.');
  }finally{setSaving(false)}
 };
 return <div className="content-section profile-page">
  <div className="profile-intro">
   <div><span className="eyebrow">YOUR SWAPLY SPACE</span><h1>Good to see you, {firstName}.</h1><p>Keep your details current and make every exchange feel more personal.</p></div>
   <Link to="/create" className="button button-primary profile-create"><Icon name="plus" size={16}/> Share an item</Link>
  </div>
  <section className="profile-banner">
   <div className="profile-banner-orbit profile-orbit-one"/><div className="profile-banner-orbit profile-orbit-two"/><span className="profile-banner-spark">✳</span>
   <div className="profile-banner-content">
    <Avatar name={user.name} size="xl"/>
    <div className="profile-banner-copy"><span className="profile-member-label"><i/> SWAPLY COMMUNITY MEMBER</span><h2>{user.name}</h2><p>{user.email}</p></div>
   </div>
   <div className="profile-banner-bottom"><span>Member since <b>{joined}</b></span><span className="profile-member-mark">S</span></div>
  </section>
  <div className="profile-dashboard-grid">
   <section className="profile-panel profile-details-panel">
    <div className="profile-panel-heading"><div><span className="profile-panel-kicker">ACCOUNT DETAILS</span><h2>Personal information</h2><p>Only your display name is shown to other members.</p></div><span className="profile-lock"><span>●</span> Private</span></div>
    <form className="profile-edit" onSubmit={saveProfile}>
     <label className="field-label">Display name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" autoComplete="name" required/></label>
     <label className="field-label">Email address<input value={user.email} disabled/><small>Your sign-in email is managed securely by Swaply.</small></label>
     <div className="profile-form-bottom"><button className="button button-primary" disabled={saving}>{saving?'Saving…':'Save changes'} {!saving&&<Icon name="arrow" size={15}/>}</button>{saved&&<span className="success-text">Your profile was saved to your account.</span>}{saveError&&<span className="profile-save-error" role="alert">{saveError}</span>}</div>
    </form>
   </section>
   <aside className="profile-sidebar">
    <section className="profile-panel profile-activity-panel"><div className="profile-panel-heading"><div><span className="profile-panel-kicker">YOUR ACTIVITY</span><h2>A little progress</h2></div><span className="profile-activity-icon">✳</span></div>
     <div className="profile-metrics"><div className="profile-metric"><span className="profile-metric-icon">↗</span><div><b>{activePosts.length}</b><span>Active listings</span></div></div><div className="profile-metric"><span className="profile-metric-icon profile-metric-purple">◎</span><div><b>{myPosts.length}</b><span>Items shared</span></div></div></div>
     <Link to="/my-posts" className="profile-view-posts">View my listings <Icon name="arrow" size={15}/></Link>
    </section>
    <section className="profile-panel profile-shortcuts"><span className="profile-panel-kicker">QUICK LINKS</span><h2>What would you like to do?</h2>
     <Link to="/my-posts" className="profile-shortcut"><span className="profile-shortcut-icon">▤</span><span><b>Manage my listings</b><small>Edit or review your shared items</small></span><span className="profile-shortcut-arrow">›</span></Link>
     <Link to="/explore" className="profile-shortcut"><span className="profile-shortcut-icon profile-shortcut-lilac">⌕</span><span><b>Explore the community</b><small>Find something you’ll love</small></span><span className="profile-shortcut-arrow">›</span></Link>
    </section>
   </aside>
  </div>
 </div>
}

function AdminPage(){
 const {posts,setPosts,users,setUsers,reports,setReports,user}=useApp();
 const [tab,setTab]=useState('Overview');
 const [search,setSearch]=useState('');
 const [editingPost,setEditingPost]=useState(null);
 const active=posts.filter(p=>p.status==='active');
 const communityPosts=posts.filter(p=>canModeratePost(user,p));
 const updatePost=(id,patch)=>setPosts(current=>current.map(post=>post.id===id&&canModeratePost(user,post)?{...post,...patch}:post));
 const editPost=post=>setEditingPost({...post,price:String(post.price??0),free:Boolean(post.free)});
 const saveModerationEdit=e=>{
  e.preventDefault();
  if(!editingPost.title.trim()||!editingPost.location.trim()||!editingPost.description.trim())return;
  const patch={title:editingPost.title.trim(),category:editingPost.category,price:editingPost.free?0:Number(editingPost.price),free:Boolean(editingPost.free),condition:editingPost.condition,location:editingPost.location.trim(),description:editingPost.description.trim(),moderatedAt:new Date().toISOString(),moderatedBy:user.id};
  updatePost(editingPost.id,patch);
  setEditingPost(null);
 };
 return <div className="content-section admin-page">
  <PageHeading eyebrow="SWAPLY CONTROL CENTER" title="Admin dashboard" subtitle="Keep the community safe, helpful, and moving."/>
  <div className="admin-tabs">{['Overview','Users','Posts','Reports'].map(x=><button key={x} className={tab===x?'active':''} onClick={()=>setTab(x)}>{x}{x==='Reports'&&reports.length>0&&<i>{reports.length}</i>}</button>)}</div>
  {tab==='Overview'&&<><div className="stats-grid"><Stat label="Total members" value={users.length} note="Demo data"/><Stat label="Active listings" value={active.length} note="Visible to members"/><Stat label="All posts" value={posts.length} note="Including hidden"/><Stat label="Open reports" value={reports.filter(r=>r.status==='open').length} note="Needs review"/></div><div className="admin-welcome"><div><span className="eyebrow">COMMUNITY HEALTH</span><h2>Everything starts with trust.</h2><p>Review new activity, respond to reports, and help keep Swaply a friendly place to share.</p></div><button className="button button-primary" onClick={()=>setTab('Reports')}>Review reports <Icon name="arrow" size={16}/></button></div></>}
  {tab==='Users'&&<><div className="admin-toolbar"><h2>Members <span className="muted-count">({users.length})</span></h2><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or email..."/></div><p className="admin-security-note">Admin can review account emails and activity. Passwords are never displayed or shared.</p><div className="admin-table"><div className="table-head"><span>Member</span><span>Joined</span><span>Role</span><span>Status / Action</span></div>{users.filter(u=>(u.name+' '+u.email).toLowerCase().includes(search.toLowerCase())).map(u=><div className="table-row" key={u.id}><div className="member-cell"><Avatar name={u.name}/><span><b>{u.name}</b><small>{u.email} · {posts.filter(p=>p.ownerId===u.id||(!p.ownerId&&p.seller===u.name)).length} posts</small></span></div><span>{u.joined}</span><span className="role-pill">{u.role}</span><button className="button button-danger button-small" onClick={()=>{if(confirm(`Remove ${u.name} from demo users?`))(setUsers(users.filter(x=>x.id!==u.id)),setPosts(posts.filter(p=>p.ownerId?p.ownerId!==u.id:p.seller!==u.name)))}}>Remove</button></div>)}</div></>}
  {tab==='Posts'&&<><div className="admin-toolbar"><h2>User listings <span className="muted-count">({communityPosts.length})</span></h2><span className="admin-security-note">Moderation only · ownership and seller identity stay with the author</span></div>{communityPosts.length?<div className="admin-post-list">{communityPosts.map(p=><div className="admin-post admin-post-expanded" key={p.id}><img src={p.images?.[0]} alt=""/><div className="admin-post-content"><b>{p.title}</b><small>{p.seller} · {money(p.free?0:p.price)} · {p.images?.length||0} photos · {p.comments?.length||0} comments</small><span className={`status-pill ${p.status==='hidden'?'hidden':''}`}>{p.status||'active'}</span>{p.moderatedAt&&<small className="moderation-stamp">Last edited by admin · {new Date(p.moderatedAt).toLocaleDateString()}</small>}{(p.comments||[]).map(c=><div className="admin-comment" key={c.id}><div><b>{c.name}</b><p>{c.text}</p></div><button className="button button-danger button-small" onClick={()=>updatePost(p.id,{comments:(p.comments||[]).filter(y=>y.id!==c.id)})}>Remove comment</button>{(c.replies||[]).map(r=><div className="admin-reply" key={r.id}><span><b>{r.name}:</b> {r.text}</span><button className="reply-link" onClick={()=>updatePost(p.id,{comments:p.comments.map(y=>y.id===c.id?{...y,replies:y.replies.filter(z=>z.id!==r.id)}:y)})}>Remove reply</button></div>)}</div>)}</div><div className="admin-post-actions"><button className="button button-outline button-small" onClick={()=>editPost(p)}>Edit</button><button className="button button-outline button-small" onClick={()=>updatePost(p.id,{status:p.status==='hidden'?'active':'hidden'})}>{p.status==='hidden'?'Show':'Hide'}</button><button className="button button-danger button-small" onClick={()=>{if(confirm('Delete this user listing?'))setPosts(current=>current.filter(x=>x.id!==p.id||!canModeratePost(user,x)))}}>Delete</button></div></div>)}</div>:<EmptyState title="No user listings to moderate" text="New community posts will appear here. Admin accounts cannot create listings."/>}</>}
  {tab==='Reports'&&<><div className="admin-toolbar"><h2>Community reports <span className="muted-count">({reports.length})</span></h2></div>{reports.length?<div className="report-list">{reports.map(r=><div className="report-item" key={r.id}><div><b>{r.title}</b><p>Reason: {r.reason}</p><span className="status-pill">{r.status}</span></div><button className="button button-outline button-small" onClick={()=>setReports(reports.map(x=>x.id===r.id?{...x,status:'reviewed'}:x))}>Mark reviewed</button></div>)}</div>:<EmptyState title="All clear for now" text="No community reports have been submitted in this demo."/>}</>}
  {editingPost&&<div className="moderation-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setEditingPost(null)}}><section className="moderation-dialog" role="dialog" aria-modal="true" aria-labelledby="moderation-title"><button className="moderation-close" type="button" onClick={()=>setEditingPost(null)} aria-label="Close">×</button><span className="eyebrow">ADMIN MODERATION</span><h2 id="moderation-title">Edit user listing</h2><p className="moderation-owner">By {editingPost.seller}. Seller identity and ownership cannot be changed.</p><form onSubmit={saveModerationEdit} className="moderation-form"><label className="field-label">Title<input value={editingPost.title} maxLength={90} onChange={e=>setEditingPost({...editingPost,title:e.target.value})} required/></label><div className="form-row"><label className="field-label">Category<select value={editingPost.category} onChange={e=>setEditingPost({...editingPost,category:e.target.value})}>{['Electronics','Home & Living','Fashion','Sports','Books','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field-label">Condition<select value={editingPost.condition} onChange={e=>setEditingPost({...editingPost,condition:e.target.value})}>{['New','Like new','Good','Fair'].map(x=><option key={x}>{x}</option>)}</select></label></div><label className="field-label">Description<textarea rows="4" value={editingPost.description} maxLength={1200} onChange={e=>setEditingPost({...editingPost,description:e.target.value})} required/></label><label className="field-label">Location<input value={editingPost.location} onChange={e=>setEditingPost({...editingPost,location:e.target.value})} required/></label><label className="check-line"><input type="checkbox" checked={editingPost.free} onChange={e=>setEditingPost({...editingPost,free:e.target.checked})}/> Free listing</label><label className="field-label">Price (EGP)<input type="number" min="0" disabled={editingPost.free} value={editingPost.price} onChange={e=>setEditingPost({...editingPost,price:e.target.value})}/></label><div className="moderation-actions"><button type="button" className="button button-outline" onClick={()=>setEditingPost(null)}>Cancel</button><button className="button button-primary">Save moderation edit</button></div></form></section></div>}
 </div>
}

function Stat({label,value,note}){return <div className="stat-card"><span>{label}</span><b>{value}</b><small>{note}</small></div>}
function AuthEntry(){
 const [introSeen,setIntroSeen]=useState(()=>{try{return sessionStorage.getItem('swaply_intro_seen')==='true'}catch{return false}});
 const [isLeaving,setIsLeaving]=useState(false);
 useEffect(()=>{
  if(introSeen)return undefined;
  const exitTimer=window.setTimeout(()=>setIsLeaving(true),2800);
  const finishTimer=window.setTimeout(()=>{
   try{sessionStorage.setItem('swaply_intro_seen','true')}catch{/* Session storage may be disabled by browser privacy settings. */}
   setIntroSeen(true);
  },3460);
  return ()=>{window.clearTimeout(exitTimer);window.clearTimeout(finishTimer)};
 },[introSeen]);
 const continueToLogin=()=>{
  if(isLeaving)return;
  setIsLeaving(true);
  window.setTimeout(()=>{
   try{sessionStorage.setItem('swaply_intro_seen','true')}catch{/* Session storage may be disabled by browser privacy settings. */}
   setIntroSeen(true);
  },560);
 };
 return introSeen?<AuthPage/>:<IntroSplash isLeaving={isLeaving} onContinue={continueToLogin}/>;
}
function IntroSplash({isLeaving,onContinue}){
 return <main className={`intro-splash ${isLeaving?'is-leaving':''}`}>
  <div className="intro-splash-glow intro-glow-one"/><div className="intro-splash-glow intro-glow-two"/>
  <button type="button" className="intro-skip" onClick={onContinue}>Skip intro <Icon name="arrow" size={14}/></button>
  <section className="intro-splash-content">
   <div className="intro-logo-stage"><span className="intro-logo-orbit orbit-a"/><span className="intro-logo-orbit orbit-b"/><LogoMark className="intro-logo-mark"/></div>
   <div className="intro-wordmark">swaply</div>
   <span className="intro-kicker">DISCOVER · SHARE · CONNECT</span>
   <h1>One person’s unused<br/><em>is another’s new favourite.</em></h1>
   <p>Give a good thing a new story — and find something you didn’t know you needed.</p>
   <button className="button intro-continue" onClick={onContinue}>Continue to sign in <Icon name="arrow" size={17}/></button>
   <div className="intro-opening-progress"><span>Opening Swaply</span><i><b/></i></div>
   <div className="intro-promise"><span>Pass it on</span><i/><span>Find something good</span><i/><span>Keep it moving</span></div>
  </section>
  <span className="intro-bottom-note">A better life for the things we share.</span>
 </main>;
}
function AuthPage(){
 const location=useLocation();
 const isLogin=location.pathname!=='/register';
 const {user}=useApp();
 const navigate=useNavigate();
 const [flipping,setFlipping]=useState(Boolean(location.state?.authFlip));
 const [name,setName]=useState('');const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [error,setError]=useState('');
 useEffect(()=>{
  if(!location.state?.authFlip)return undefined;
  const timer=window.setTimeout(()=>{setFlipping(false);navigate(location.pathname,{replace:true,state:null})},1000);
  return ()=>window.clearTimeout(timer);
 },[location.key,location.pathname,location.state?.authFlip,navigate]);
 if(user)return <Navigate to="/" replace/>;
 const switchMode=next=>{setError('');setFlipping(true);navigate(next==='login'?'/login':'/register',{replace:true,state:{authFlip:true}})};
 const submit=async e=>{e.preventDefault();setError('');const normalized=email.trim().toLowerCase();
  if(!supabase){setError('Supabase is not configured. Add the project URL and public key.');return}
  if(!normalized.includes('@')||password.length<6){setError('Enter a valid email and a password with at least 6 characters.');return}
  if(isLogin){const {error:loginError}=await supabase.auth.signInWithPassword({email:normalized,password});if(loginError){setError(loginError.message);return}navigate('/',{replace:true});return}
  if(!name.trim()){setError('Please enter your name.');return}
  const {data,error:signUpError}=await supabase.auth.signUp({email:normalized,password,options:{data:{name:name.trim()}}});
  if(signUpError){setError(signUpError.message);return}
  if(data.user)await supabase.from('profiles').upsert({id:data.user.id,name:name.trim(),role:'user'});
  if(!data.session){setError('Account created. Check your email to confirm, then sign in.');return}
  navigate('/',{replace:true});
 };
 return <main className={`auth-stage ${isLogin?'is-login':'is-register'}`}>
  <div className={`auth-card ${isLogin?'is-login':'is-register'} ${flipping?'is-flipping':''}`}>
   <section className="auth-form-side">
    <Link to="/login" className="auth-brand"><LogoMark className="splash-logo"/><span>swaply</span></Link>
    <div className="auth-form-content" key={isLogin?'login':'register'}>
     <span className="eyebrow">{isLogin?'WELCOME BACK':'JOIN THE COMMUNITY'}</span>
     <h1>{isLogin?'Sign in':'Create account'}</h1>
     <p className="auth-form-lead">{isLogin?'Welcome back. Your next good find is waiting.':'Create your Swaply account and start sharing.'}</p>
     <form onSubmit={submit}>
      {!isLogin&&<label className="field-label">Your name<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Alex Morgan" required/></label>}
      <label className="field-label">Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label>
      <label className="field-label">Password<input type="password" autoComplete={isLogin?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" minLength={6} required/></label>
      {error&&<p className="form-error">{error}</p>}
      <button className="button button-primary auth-submit">{isLogin?'SIGN IN':'CREATE ACCOUNT'} <Icon name="arrow" size={16}/></button>
     </form>
     <div className="auth-mobile-switch">{isLogin?<>New to Swaply? <button onClick={()=>switchMode('register')}>Create an account</button></>:<>Already a member? <button onClick={()=>switchMode('login')}>Sign in</button></>}</div>
     <p className="auth-privacy-note">Your account is secured and stored by Supabase.</p>
    </div>
   </section>
   <aside className="auth-image-side">
    <div className="auth-image-overlay"/>
    <div className="auth-image-copy" key={isLogin?'login':'register'}>
     <span className="auth-image-kicker">{isLogin?'DISCOVER • SHARE • CONNECT':'YOUR NEXT CHAPTER STARTS HERE'}</span>
     <h2>{isLogin?<>Hello,<br/>Friend!</>:<>Welcome<br/>to Swaply.</>}</h2>
     <p>{isLogin?'Enter your personal details and start your journey with us.':'Join a community where good things find a new home.'}</p>
     <button className="auth-outline-button" onClick={()=>switchMode(isLogin?'register':'login')}>{isLogin?'CREATE ACCOUNT':'SIGN IN'} <Icon name="arrow" size={16}/></button>
    </div>
    <span className="auth-image-foot">A better life for the things we share. ✳</span>
   </aside>
  </div>
 </main>
}

function EmptyState({title,text,action}){return <div className="empty-state"><span className="empty-icon">✳</span><h2>{title}</h2><p>{text}</p>{action}</div>}
export default App

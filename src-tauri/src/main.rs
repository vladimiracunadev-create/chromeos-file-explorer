#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use serde::Serialize;
use std::{env, fs, io, path::{Path, PathBuf}, process::Command, time::UNIX_EPOCH};

type R<T> = Result<T, String>;
fn err(e: impl std::fmt::Display) -> String { e.to_string() }
fn home() -> R<PathBuf> { env::var_os("HOME").map(PathBuf::from).ok_or("HOME no disponible".into()) }
fn roots() -> Vec<PathBuf> { home().into_iter().chain([PathBuf::from("/mnt/chromeos"), PathBuf::from("/mnt/shared")]).filter_map(|p| p.canonicalize().ok()).collect() }
// Todas las operaciones se limitan a HOME y carpetas compartidas con Linux.
fn checked(path: &str) -> R<PathBuf> {
    let p = fs::canonicalize(path).map_err(err)?;
    if roots().iter().any(|r| p.starts_with(r)) { Ok(p) } else { Err("Ruta fuera del espacio autorizado".into()) }
}
fn dir(path: &str) -> R<PathBuf> { let p=checked(path)?; if p.is_dir() { Ok(p) } else { Err("No es una carpeta".into()) } }
fn mutable(path: &str) -> R<PathBuf> {
    // No operar sobre enlaces simbólicos ni sobre raíces de acceso.
    if fs::symlink_metadata(path).map_err(err)?.file_type().is_symlink() { return Err("Enlace simbólico: operación no permitida".into()); }
    let p=checked(path)?; if roots().contains(&p) { return Err("No se puede modificar una raíz".into()); } Ok(p)
}
fn valid_name(name: &str) -> R<()> {
    if name.trim().is_empty() || name == "." || name == ".." || name.contains('/') || name.contains('\0') { Err("Nombre inválido".into()) } else { Ok(()) }
}
fn vacant(p: &Path) -> R<()> { match fs::symlink_metadata(p) { Ok(_) => Err("Ya existe un archivo o carpeta con ese nombre".into()), Err(e) if e.kind()==io::ErrorKind::NotFound => Ok(()), Err(e)=>Err(err(e)) } }
fn child(parent: &Path,name: &str) -> R<PathBuf> { valid_name(name)?; let p=parent.join(name); vacant(&p)?; Ok(p) }
#[derive(Serialize)] struct Entry { name:String,path:String,kind:String,size:u64,modified:u64 }
fn entry(p: &Path) -> Option<Entry> {
    let m=fs::symlink_metadata(p).ok()?;
    let kind=if m.file_type().is_symlink(){"link"}else if m.is_dir(){"folder"}else if m.is_file(){"file"}else{"other"};
    Some(Entry{name:p.file_name()?.to_str()?.to_owned(),path:p.to_str()?.to_owned(),kind:kind.into(),size:m.len(),modified:m.modified().ok().and_then(|t|t.duration_since(UNIX_EPOCH).ok()).map(|t|t.as_secs()).unwrap_or(0)})
}
#[derive(Serialize)] struct Location { name:String,path:String }
#[tauri::command] fn locations() -> R<Vec<Location>> {
    let h=home()?; let mut items=vec![("Archivos Linux",h.clone()),("Documentos",h.join("Documents")),("Descargas Linux",h.join("Downloads"))];
    for r in ["/mnt/chromeos","/mnt/shared"] { let p=PathBuf::from(r); items.extend([("ChromeOS compartido",p.clone()),("Mis archivos",p.join("MyFiles")),("Descargas ChromeOS",p.join("MyFiles/Downloads")),("Google Drive",p.join("GoogleDrive")),("USB y unidades",p.join("removable"))]); }
    Ok(items.into_iter().filter_map(|(name,p)| { let s=p.to_str()?; dir(s).ok()?; Some(Location{name:name.into(),path:s.into()}) }).collect())
}
#[derive(Serialize)] struct Listing { path:String,parent:Option<String>,entries:Vec<Entry>,truncated:bool }
#[tauri::command] async fn list_dir(path:String, hidden:bool) -> R<Listing> {
    let p=dir(&path)?; let mut entries=Vec::new(); let mut truncated=false;
    for item in fs::read_dir(&p).map_err(err)? { let item=item.map_err(err)?; if !hidden && item.file_name().to_string_lossy().starts_with('.') {continue} if entries.len()>=10000 {truncated=true;break} if let Some(e)=entry(&item.path()){entries.push(e)} }
    let parent=p.parent().and_then(|q|q.to_str()).filter(|s|dir(s).is_ok()).map(str::to_owned);
    Ok(Listing{path:p.to_string_lossy().into_owned(),parent,entries,truncated})
}
#[tauri::command] async fn search(path:String,query:String,hidden:bool) -> R<Vec<Entry>> {
    let root=dir(&path)?; let q=query.trim().to_lowercase(); if q.is_empty(){return Ok(vec![])}
    let mut stack=vec![root]; let mut results=vec![]; let mut scanned=0;
    while let Some(p)=stack.pop(){let Ok(iter)=fs::read_dir(p) else {continue}; for i in iter.flatten(){scanned+=1; if scanned>50000 || results.len()>=1000 {return Ok(results)} let name=i.file_name().to_string_lossy().into_owned();if !hidden && name.starts_with('.') {continue} if let Some(e)=entry(&i.path()){if e.kind=="folder"{stack.push(i.path())} if name.to_lowercase().contains(&q){results.push(e)}} }} Ok(results)
}
#[tauri::command] fn new_folder(path:String,name:String) -> R<()> { fs::create_dir(child(&dir(&path)?,&name)?).map_err(err) }
#[tauri::command] fn new_file(path:String,name:String) -> R<()> { let target=child(&dir(&path)?,&name)?; fs::OpenOptions::new().write(true).create_new(true).open(target).map(|_| ()).map_err(err) }
#[tauri::command] fn rename_item(path:String,name:String) -> R<()> { let p=mutable(&path)?; let dst=child(p.parent().ok_or("Sin carpeta padre")?,&name)?; no_clobber_move(&p,&dst) }
fn no_clobber_move(src:&Path,dst:&Path)->R<()> { vacant(dst)?; let status=Command::new("mv").args(["-nT","--"]).arg(src).arg(dst).status().map_err(err)?; if status.success() && fs::symlink_metadata(src).is_err(){Ok(())}else{Err("No se pudo mover; comprueba permisos o conflicto de nombres".into())} }
fn copy_tree(src:&Path,dst:&Path)->R<()> {
    let m=fs::symlink_metadata(src).map_err(err)?; if m.file_type().is_symlink(){return Err("No se copian enlaces simbólicos".into())} vacant(dst)?;
    if m.is_dir(){fs::create_dir(dst).map_err(err)?; for i in fs::read_dir(src).map_err(err)? {let i=i.map_err(err)?;copy_tree(&i.path(),&dst.join(i.file_name()))?;} } else if m.is_file(){let mut input=fs::File::open(src).map_err(err)?;let mut output=fs::OpenOptions::new().write(true).create_new(true).open(dst).map_err(err)?;io::copy(&mut input,&mut output).map_err(err)?;} else {return Err("Tipo de archivo no admitido".into())} Ok(())
}
#[tauri::command] async fn transfer(paths:Vec<String>,destination:String,cut:bool)->R<()> {
    let dst=dir(&destination)?; for s in paths {let p=mutable(&s)?; let target=dst.join(p.file_name().ok_or("Sin nombre")?); if dst.starts_with(&p){return Err("No se puede copiar/mover una carpeta dentro de sí misma".into())} if cut {no_clobber_move(&p,&target)?;}else{copy_tree(&p,&target)?;}} Ok(())
}
#[tauri::command] async fn trash_item(path:String)->R<()> {let p=mutable(&path)?; let status=Command::new("gio").arg("trash").arg("--").arg(p).status().map_err(err)?;if status.success(){Ok(())}else{Err("La papelera no está disponible en esta unidad; no se eliminó permanentemente".into())}}
#[tauri::command] fn open_item(path:String)->R<()> {let p=checked(&path)?; if !p.is_file(){return Err("No es un archivo normal".into())} Command::new("xdg-open").arg(p).spawn().map_err(err)?;Ok(())}
#[tauri::command] fn properties(path:String)->R<Entry>{let p=checked(&path)?; entry(&p).ok_or("No se pudieron leer propiedades".into())}
fn main(){tauri::Builder::default().invoke_handler(tauri::generate_handler![locations,list_dir,search,new_folder,new_file,rename_item,transfer,trash_item,open_item,properties]).run(tauri::generate_context!()).expect("Error al iniciar el explorador");}

#[cfg(test)] mod tests {
    use super::*;
    #[test] fn reject_invalid_names(){for s in ["", " ", ".", "..", "../a", "a/b", "a\0b"] {assert!(valid_name(s).is_err());} assert!(valid_name("Informe ñ 2026.txt").is_ok());}
    #[test] fn child_rejects_existing_name(){let p=env::temp_dir().join(format!("explorer-child-{}",std::process::id()));fs::create_dir_all(&p).unwrap();fs::write(p.join("a"),b"x").unwrap();assert!(child(&p,"a").is_err());assert!(child(&p,"b").is_ok());fs::remove_dir_all(p).unwrap();}
    #[test] fn copy_does_not_overwrite(){let p=env::temp_dir().join(format!("explorer-test-{}",std::process::id()));fs::create_dir(&p).unwrap();let a=p.join("a");let b=p.join("b");fs::write(&a,b"origen").unwrap();fs::write(&b,b"destino").unwrap();assert!(copy_tree(&a,&b).is_err());assert_eq!(fs::read(&b).unwrap(),b"destino");let c=p.join("c");copy_tree(&a,&c).unwrap();assert_eq!(fs::read(&c).unwrap(),b"origen");fs::remove_dir_all(p).unwrap();}
}

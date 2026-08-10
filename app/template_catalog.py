import json

import tomc_file_format


class TemplateCatalog:
    def __init__(self, templates_dir, slugify_fn):
        self.templates_dir = templates_dir
        self.slugify_fn = slugify_fn
        self._stamp = None
        self._manifest_stamp = None
        self._manifest_items = []
        self._source_files = []
        self._definitions = []

    def clear(self):
        self._stamp = None
        self._manifest_stamp = None
        self._manifest_items = []
        self._source_files = []
        self._definitions = []

    def definitions(self):
        manifest = self.templates_dir / "templates.json"
        manifest_stamp = self.file_stamp(manifest)
        if self._stamp and manifest_stamp == self._manifest_stamp:
            stamp = self.definition_stamp(manifest_stamp, self._source_files)
            if stamp == self._stamp:
                return [dict(template) for template in self._definitions]
            manifest_items = self._manifest_items
        else:
            manifest_items = self.manifest_items(manifest)
            source_files = self.source_files_from_items(manifest_items)
            stamp = self.definition_stamp(manifest_stamp, source_files)
        if stamp == self._stamp:
            return [dict(template) for template in self._definitions]
        definitions, source_files = self.load_definitions(manifest_items)
        stamp = self.definition_stamp(manifest_stamp, source_files)
        self._manifest_stamp = manifest_stamp
        self._manifest_items = manifest_items
        self._source_files = source_files
        self._stamp = stamp
        self._definitions = definitions
        return [dict(template) for template in definitions]

    def definition_stamp(self, manifest_stamp, source_files):
        return tuple([manifest_stamp] + [
            (file_name, self.file_stamp(self.templates_dir / file_name))
            for file_name in source_files
        ])

    def file_stamp(self, path):
        try:
            stat = path.stat()
            return (True, getattr(stat, "st_mtime_ns", None), getattr(stat, "st_size", None))
        except OSError:
            return (False, None, None)

    def manifest_items(self, manifest):
        if not manifest.exists():
            return []
        try:
            data = json.loads(manifest.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return []
        return data if isinstance(data, list) else []

    def source_files_from_items(self, manifest_items):
        source_files = []
        for item in manifest_items:
            template_id = str(item.get("id") or "").strip()
            file_name = str(item.get("file") or tomc_file_format.project_file_name(template_id)).strip()
            if template_id and file_name:
                source_files.append(file_name)
        return source_files

    def load_definitions(self, manifest_items):
        templates = []
        source_files = []
        for item in manifest_items:
            template_id = str(item.get("id") or "").strip()
            name = str(item.get("name") or template_id).strip()
            file_name = str(item.get("file") or tomc_file_format.project_file_name(template_id)).strip()
            source_path = self.templates_dir / file_name
            if template_id and file_name:
                source_files.append(file_name)
            if not template_id or not name or not source_path.exists():
                continue
            try:
                source = source_path.read_text(encoding="utf-8")
            except OSError:
                continue
            templates.append({
                "id": f"template-{self.slugify_fn(template_id)}",
                "name": name,
                "source": source,
            })
        return templates, source_files


def sync_template_projects(
    index,
    workspace_paths,
    workspace_id,
    templates,
    *,
    template_folder_id,
    token_fn,
    ensure_access_fn,
    now_fn,
):
    changed = False
    projects = index.setdefault("projects", [])
    now = now_fn()
    valid_template_ids = {template["id"] for template in templates}
    stale_templates = [
        project for project in projects
        if project.get("template")
        and project.get("folderId") == template_folder_id
        and str(project.get("id") or "").startswith("template-")
        and project.get("id") not in valid_template_ids
    ]
    for project in stale_templates:
        projects.remove(project)
        path = workspace_paths.project_path(project.get("id") or "", workspace_id)
        if path and path.exists():
            try:
                path.unlink()
            except OSError:
                pass
        if index.get("currentId") == project.get("id"):
            index["currentId"] = next(
                (item.get("id") for item in projects if not item.get("template")),
                projects[0].get("id") if projects else "",
            )
        changed = True

    projects_by_id = {project["id"]: project for project in projects}
    for template in templates:
        project_id = template["id"]
        path = workspace_paths.project_path(project_id, workspace_id)
        if path and (project_id not in projects_by_id or projects_by_id[project_id].get("template")):
            try:
                current_source = path.read_text(encoding="utf-8") if path.exists() else None
            except OSError:
                current_source = None
            source = template["source"]
            if tomc_file_format.is_tomc_path(path):
                source = tomc_file_format.ensure_tomc_document(source, title=template["name"])
            if current_source != source:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(source, encoding="utf-8")
                changed = True
        if project_id in projects_by_id:
            project = projects_by_id[project_id]
            updates = {
                "name": template["name"],
                "folderId": template_folder_id,
                "template": True,
            }
            for key, value in updates.items():
                if project.get(key) != value:
                    project[key] = value
                    changed = True
            continue

        project = {
            "id": project_id,
            "name": template["name"],
            "folderId": template_folder_id,
            "template": True,
            "shareId": token_fn(index),
            "createdAt": now,
            "updatedAt": now,
        }
        projects.append(project)
        if ensure_access_fn(project, index):
            changed = True
        changed = True
    return changed

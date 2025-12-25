// 知识库管理系统
class KnowledgeBaseManager {
    constructor() {
        this.notes = [];
        this.folders = [];
        this.tags = [];
        this.templates = [];
        this.currentNote = null;
        this.currentView = 'list';
        
        // 初始化存储系统
        this.initStorage();
        
        // 初始化事件监听
        this.initEventListeners();
        
        // 加载数据
        this.loadAllData();
        
        // 更新统计信息
        this.updateStatistics();
        
        // 显示存储位置信息
        this.showStorageInfo();
    }
    
    // 初始化本地存储系统
    initStorage() {
        // 确定存储位置
        this.storageBasePath = this.getStorageBasePath();
        
        // 创建必要的目录结构
        this.createStorageStructure();
        
        // 设置存储位置显示
        this.displayStoragePath();
    }
    
    // 获取存储基路径
    getStorageBasePath() {
        // 优先使用IndexedDB（现代浏览器）
        if ('indexedDB' in window) {
            return 'indexedDB://knowledge-base';
        }
        
        // 使用LocalStorage作为备选
        return 'localStorage://knowledge-base';
    }
    
    // 创建存储目录结构
    createStorageStructure() {
        const structure = {
            notes: [],
            folders: [],
            tags: [],
            templates: [],
            config: {
                version: '1.0.0',
                created: new Date().toISOString(),
                lastSync: new Date().toISOString()
            }
        };
        
        // 初始化LocalStorage
        if (!localStorage.getItem('knowledgeBase')) {
            localStorage.setItem('knowledgeBase', JSON.stringify(structure));
        }
        
        // 初始化IndexedDB
        this.initIndexedDB();
    }
    
    // 初始化IndexedDB
    initIndexedDB() {
        if (!('indexedDB' in window)) return;
        
        const request = indexedDB.open('KnowledgeBaseDB', 1);
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            
            // 创建对象存储
            if (!db.objectStoreNames.contains('notes')) {
                const notesStore = db.createObjectStore('notes', { keyPath: 'id' });
                notesStore.createIndex('createdAt', 'createdAt', { unique: false });
                notesStore.createIndex('updatedAt', 'updatedAt', { unique: false });
                notesStore.createIndex('folderId', 'folderId', { unique: false });
                notesStore.createIndex('tags', 'tags', { unique: false, multiEntry: true });
            }
            
            if (!db.objectStoreNames.contains('folders')) {
                const foldersStore = db.createObjectStore('folders', { keyPath: 'id' });
                foldersStore.createIndex('parentId', 'parentId', { unique: false });
            }
            
            if (!db.objectStoreNames.contains('tags')) {
                db.createObjectStore('tags', { keyPath: 'id' });
            }
            
            if (!db.objectStoreNames.contains('templates')) {
                db.createObjectStore('templates', { keyPath: 'id' });
            }
        };
        
        request.onsuccess = (event) => {
            this.db = event.target.result;
            console.log('IndexedDB初始化成功');
        };
        
        request.onerror = (event) => {
            console.error('IndexedDB初始化失败:', event);
        };
    }
    
    // 显示存储位置信息
    displayStoragePath() {
        let storageInfo = '';
        
        if ('indexedDB' in window) {
            storageInfo = `IndexedDB数据库: knowledge-base (浏览器内部存储)`;
        } else {
            storageInfo = `LocalStorage: 浏览器本地存储 (上限约5MB)`;
        }
        
        document.getElementById('storage-path').textContent = storageInfo;
        
        // 显示目录结构
        this.displayDirectoryTree();
    }
    
    // 显示目录树结构
    displayDirectoryTree() {
        const data = this.getStorageData();
        let treeStructure = '';
        
        // 构建树形结构
        if (data) {
            treeStructure += 'knowledge-base/\n';
            treeStructure += '├── notes/          # 笔记存储\n';
            treeStructure += `│   └── ${data.notes?.length || 0} 个笔记文件\n`;
            treeStructure += '├── folders/        # 文件夹配置\n';
            treeStructure += `│   └── ${data.folders?.length || 0} 个文件夹\n`;
            treeStructure += '├── tags/           # 标签系统\n';
            treeStructure += `│   └── ${data.tags?.length || 0} 个标签\n`;
            treeStructure += '├── templates/      # 模板库\n';
            treeStructure += `│   └── ${data.templates?.length || 0} 个模板\n`;
            treeStructure += '└── config.json     # 配置文件\n';
            treeStructure += `\n总大小: ${this.getStorageSize()} KB`;
        } else {
            treeStructure = '正在加载目录结构...';
        }
        
        document.getElementById('directory-tree').textContent = treeStructure;
    }
    
    // 获取存储数据
    getStorageData() {
        const data = localStorage.getItem('knowledgeBase');
        return data ? JSON.parse(data) : null;
    }
    
    // 计算存储大小
    getStorageSize() {
        const data = localStorage.getItem('knowledgeBase') || '';
        return Math.round((data.length * 2) / 1024); // 近似计算KB
    }
    
    // 加载所有数据
    loadAllData() {
        this.loadNotes();
        this.loadFolders();
        this.loadTags();
        this.loadTemplates();
        this.renderNotesList();
        this.renderFoldersTree();
        this.renderTagsCloud();
        this.renderTemplatesGrid();
    }
    
    // 加载笔记
    loadNotes() {
        const data = this.getStorageData();
        this.notes = data?.notes || [];
        this.updateNotesCount();
    }
    
    // 加载文件夹
    loadFolders() {
        const data = this.getStorageData();
        this.folders = data?.folders || [
            { id: '1', name: '工作笔记', color: '#3B82F6', icon: 'briefcase' },
            { id: '2', name: '学习资料', color: '#10B981', icon: 'book' },
            { id: '3', name: '个人想法', color: '#F59E0B', icon: 'lightbulb' },
            { id: '4', name: '项目计划', color: '#EF4444', icon: 'target' }
        ];
    }
    
    // 加载标签
    loadTags() {
        const data = this.getStorageData();
        this.tags = data?.tags || [
            { id: '1', name: '重要', color: '#EF4444', count: 0 },
            { id: '2', name: '待办', color: '#F59E0B', count: 0 },
            { id: '3', name: '已完成', color: '#10B981', count: 0 },
            { id: '4', name: '研究', color: '#3B82F6', count: 0 },
            { id: '5', name: '创意', color: '#8B5CF6', count: 0 }
        ];
    }
    
    // 加载模板
    loadTemplates() {
        this.templates = [
            {
                id: '1',
                name: '会议记录',
                content: '# 会议记录\n\n## 基本信息\n- 会议主题: \n- 时间: \n- 地点: \n- 参会人员: \n\n## 议程\n1. \n2. \n3. \n\n## 决议事项\n- [ ] \n- [ ] \n\n## 后续行动\n- 负责人: \n- 截止时间: ',
                category: '工作'
            },
            {
                id: '2',
                name: '项目计划',
                content: '# 项目计划\n\n## 项目概述\n- 项目名称: \n- 目标: \n- 时间范围: \n- 负责人: \n\n## 里程碑\n- [ ] 阶段1: \n- [ ] 阶段2: \n- [ ] 阶段3: \n\n## 风险评估\n- 风险1: \n- 应对措施: ',
                category: '工作'
            },
            {
                id: '3',
                name: '读书笔记',
                content: '# 读书笔记\n\n## 基本信息\n- 书名: \n- 作者: \n- 阅读时间: \n- 评分: ⭐⭐⭐⭐⭐\n\n## 核心观点\n1. \n2. \n3. \n\n## 精彩摘录\n> \n\n## 个人感悟\n\n## 行动指南',
                category: '学习'
            },
            {
                id: '4',
                name: '日报',
                content: '# 日报\n\n## 今日完成\n1. \n2. \n3. \n\n## 遇到的问题\n- \n- \n\n## 明日计划\n1. \n2. \n3. \n\n## 心得感悟\n',
                category: '日常'
            }
        ];
    }
    
    // 保存数据到本地存储
    saveData() {
        const data = {
            notes: this.notes,
            folders: this.folders,
            tags: this.tags,
            templates: this.templates,
            config: {
                version: '1.0.0',
                updated: new Date().toISOString()
            }
        };
        
        localStorage.setItem('knowledgeBase', JSON.stringify(data));
        
        // 同时保存到IndexedDB
        this.saveToIndexedDB(data);
        
        // 更新显示
        this.updateStatistics();
        this.displayDirectoryTree();
        
        // 显示保存成功提示
        this.showNotification('数据已保存到本地存储', 'success');
    }
    
    // 保存到IndexedDB
    saveToIndexedDB(data) {
        if (!this.db) return;
        
        const transaction = this.db.transaction(['notes', 'folders', 'tags', 'templates'], 'readwrite');
        
        // 保存笔记
        const notesStore = transaction.objectStore('notes');
        data.notes.forEach(note => {
            notesStore.put(note);
        });
        
        // 保存文件夹
        const foldersStore = transaction.objectStore('folders');
        data.folders.forEach(folder => {
            foldersStore.put(folder);
        });
        
        // 保存标签
        const tagsStore = transaction.objectStore('tags');
        data.tags.forEach(tag => {
            tagsStore.put(tag);
        });
        
        // 保存模板
        const templatesStore = transaction.objectStore('templates');
        data.templates.forEach(template => {
            templatesStore.put(template);
        });
    }
    
    // 初始化事件监听
    initEventListeners() {
        // 新建笔记按钮
        document.getElementById('new-note-btn').addEventListener('click', () => {
            this.createNewNote();
        });
        
        // 保存笔记按钮
        document.getElementById('save-note').addEventListener('click', () => {
            this.saveCurrentNote();
        });
        
        // 关闭编辑器
        document.getElementById('close-editor').addEventListener('click', () => {
            this.closeEditor();
        });
        
        // 搜索功能
        document.getElementById('global-search').addEventListener('input', (e) => {
            this.searchNotes(e.target.value);
        });
        
        // 工作区切换
        document.querySelectorAll('.workspace-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchWorkspace(e.target.dataset.view);
            });
        });
        
        // 视图切换
        document.querySelectorAll('.view-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchView(e.target.dataset.view);
            });
        });
        
        // 编辑器格式化按钮
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.formatEditorText(e.target.dataset.format);
            });
        });
        
        // 内容整理工具
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.runOrganizerTool(e.target.dataset.tool);
            });
        });
        
        // 重要性评分
        document.querySelectorAll('#importance-stars i').forEach(star => {
            star.addEventListener('click', (e) => {
                this.setImportance(e.target.dataset.value);
            });
        });
        
        // 显示存储位置
        document.getElementById('show-storage-path').addEventListener('click', (e) => {
            e.preventDefault();
            this.showStorageInfoModal();
        });
        
        // 复制存储路径
        document.getElementById('copy-path').addEventListener('click', () => {
            this.copyStoragePath();
        });
        
        // 打开文件夹
        document.getElementById('open-folder').addEventListener('click', () => {
            this.openStorageFolder();
        });
        
        // 备份数据
        document.getElementById('backup-data').addEventListener('click', () => {
            this.backupData();
        });
        
        // 导入数据
        document.getElementById('import-data').addEventListener('click', () => {
            this.importData();
        });
        
        // 关闭模态框
        document.querySelector('.modal-close').addEventListener('click', () => {
            this.hideModal();
        });
        
        // 点击模态框外部关闭
        document.getElementById('storage-info-modal').addEventListener('click', (e) => {
            if (e.target.id === 'storage-info-modal') {
                this.hideModal();
            }
        });
        
        // 编辑器内容变化监听
        document.getElementById('editor-content').addEventListener('input', () => {
            this.updatePreview();
            this.updateEditorStats();
        });
    }
    
    // 创建新笔记
    createNewNote() {
        this.currentNote = {
            id: 'note_' + Date.now(),
            title: '新笔记',
            content: '',
            folderId: '',
            tags: [],
            importance: 3,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            wordCount: 0
        };
        
        this.openEditor();
        this.updateEditorContent();
    }
    
    // 打开编辑器
    openEditor() {
        document.getElementById('editor-sidebar').style.display = 'block';
        document.getElementById('editor-title').textContent = '编辑笔记';
        this.updateEditorContent();
    }
    
    // 关闭编辑器
    closeEditor() {
        document.getElementById('editor-sidebar').style.display = 'none';
        this.currentNote = null;
    }
    
    // 更新编辑器内容
    updateEditorContent() {
        if (!this.currentNote) return;
        
        document.getElementById('note-title').value = this.currentNote.title;
        document.getElementById('editor-content').innerHTML = this.currentNote.content || '';
        this.updatePreview();
        this.updateEditorStats();
        
        // 更新重要性评分
        this.updateImportanceStars(this.currentNote.importance || 3);
        
        // 更新标签显示
        this.updateTagsInput();
        
        // 更新文件夹选择
        this.updateFolderSelect();
    }
    
    // 更新重要性星星
    updateImportanceStars(value) {
        const stars = document.querySelectorAll('#importance-stars i');
        stars.forEach((star, index) => {
            if (index < value) {
                star.className = 'fas fa-star active';
            } else {
                star.className = 'far fa-star';
            }
        });
    }
    
    // 设置重要性
    setImportance(value) {
        if (!this.currentNote) return;
        this.currentNote.importance = parseInt(value);
        this.updateImportanceStars(value);
    }
    
    // 更新标签输入
    updateTagsInput() {
        const tagsInput = document.getElementById('tags-input');
        tagsInput.innerHTML = '';
        
        if (this.currentNote.tags && this.currentNote.tags.length > 0) {
            this.currentNote.tags.forEach(tag => {
                const tagElement = document.createElement('span');
                tagElement.className = 'tag';
                tagElement.textContent = tag;
                tagElement.addEventListener('click', () => {
                    this.removeTag(tag);
                });
                tagsInput.appendChild(tagElement);
            });
        }
        
        // 添加输入框
        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = '添加标签...';
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.value.trim()) {
                this.addTag(e.target.value.trim());
                e.target.value = '';
            }
        });
        tagsInput.appendChild(input);
    }
    
    // 添加标签
    addTag(tagName) {
        if (!this.currentNote) return;
        
        if (!this.currentNote.tags) {
            this.currentNote.tags = [];
        }
        
        if (!this.currentNote.tags.includes(tagName)) {
            this.currentNote.tags.push(tagName);
            
            // 更新标签云统计
            const existingTag = this.tags.find(t => t.name === tagName);
            if (existingTag) {
                existingTag.count++;
            } else {
                this.tags.push({
                    id: 'tag_' + Date.now(),
                    name: tagName,
                    color: this.getRandomColor(),
                    count: 1
                });
            }
            
            this.updateTagsInput();
            this.renderTagsCloud();
        }
    }
    
    // 移除标签
    removeTag(tagName) {
        if (!this.currentNote || !this.currentNote.tags) return;
        
        const index = this.currentNote.tags.indexOf(tagName);
        if (index > -1) {
            this.currentNote.tags.splice(index, 1);
            
            // 更新标签云统计
            const existingTag = this.tags.find(t => t.name === tagName);
            if (existingTag && existingTag.count > 0) {
                existingTag.count--;
            }
            
            this.updateTagsInput();
            this.renderTagsCloud();
        }
    }
    
    // 更新文件夹选择
    updateFolderSelect() {
        const select = document.getElementById('note-folder');
        select.innerHTML = '<option value="">选择文件夹</option>';
        
        this.folders.forEach(folder => {
            const option = document.createElement('option');
            option.value = folder.id;
            option.textContent = folder.name;
            if (this.currentNote && this.currentNote.folderId === folder.id) {
                option.selected = true;
            }
            select.appendChild(option);
        });
        
        // 监听变化
        select.addEventListener('change', (e) => {
            if (this.currentNote) {
                this.currentNote.folderId = e.target.value;
            }
        });
    }
    
    // 保存当前笔记
    saveCurrentNote() {
        if (!this.currentNote) return;
        
        // 获取当前内容
        this.currentNote.title = document.getElementById('note-title').value.trim();
        this.currentNote.content = document.getElementById('editor-content').innerHTML;
        this.currentNote.updatedAt = new Date().toISOString();
        this.currentNote.wordCount = this.countWords(this.currentNote.content);
        
        // 如果是新笔记，添加到列表
        const existingIndex = this.notes.findIndex(n => n.id === this.currentNote.id);
        if (existingIndex === -1) {
            this.notes.unshift(this.currentNote);
        } else {
            this.notes[existingIndex] = this.currentNote;
        }
        
        // 保存数据
        this.saveData();
        
        // 更新显示
        this.renderNotesList();
        this.updateNotesCount();
        
        // 显示保存成功
        this.showNotification('笔记保存成功', 'success');
    }
    
    // 搜索笔记
    searchNotes(keyword) {
        if (!keyword.trim()) {
            this.renderNotesList();
            return;
        }
        
        const filteredNotes = this.notes.filter(note => {
            const searchText = keyword.toLowerCase();
            return note.title.toLowerCase().includes(searchText) ||
                   note.content.toLowerCase().includes(searchText) ||
                   (note.tags && note.tags.some(tag => tag.toLowerCase().includes(searchText)));
        });
        
        this.renderNotesList(filteredNotes);
    }
    
    // 切换工作区
    switchWorkspace(view) {
        // 更新激活状态
        document.querySelectorAll('.workspace-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        event.target.classList.add('active');
        
        // 显示对应视图
        document.querySelectorAll('.notes-container, .graph-container, .templates-container').forEach(container => {
            container.classList.add('hidden');
        });
        
        switch(view) {
            case 'notes':
                document.getElementById('notes-container').classList.remove('hidden');
                break;
            case 'knowledge-graph':
                document.getElementById('graph-container').classList.remove('hidden');
                this.generateKnowledgeGraph();
                break;
            case 'templates':
                document.getElementById('templates-container').classList.remove('hidden');
                break;
            case 'trash':
                // 显示回收站
                break;
        }
    }
    
    // 切换视图
    switchView(view) {
        this.currentView = view;
        
        // 更新激活状态
        document.querySelectorAll('.view-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        event.target.classList.add('active');
        
        // 应用视图样式
        const container = document.getElementById('notes-container');
        container.className = 'notes-container ' + view + '-view';
        
        if (view === 'grid') {
            container.style.gridTemplateColumns = 'repeat(auto-fill, minmax(300px, 1fr))';
        } else if (view === 'list') {
            container.style.gridTemplateColumns = '1fr';
        }
    }
    
    // 格式化编辑器文本
    formatEditorText(format) {
        const editor = document.getElementById('editor-content');
        const selection = window.getSelection();
        
        if (selection.rangeCount === 0) return;
        
        const range = selection.getRangeAt(0);
        const selectedText = range.toString();
        
        let formattedText = selectedText;
        
        switch(format) {
            case 'bold':
                formattedText = `<strong>${selectedText}</strong>`;
                break;
            case 'italic':
                formattedText = `<em>${selectedText}</em>`;
                break;
            case 'underline':
                formattedText = `<u>${selectedText}</u>`;
                break;
            case 'heading':
                formattedText = `<h3>${selectedText}</h3>`;
                break;
            case 'list':
                formattedText = `<ul><li>${selectedText}</li></ul>`;
                break;
            case 'code':
                formattedText = `<code>${selectedText}</code>`;
                break;
            case 'link':
                const url = prompt('请输入链接地址:');
                if (url) {
                    formattedText = `<a href="${url}" target="_blank">${selectedText}</a>`;
                }
                break;
            case 'image':
                const imageUrl = prompt('请输入图片地址:');
                if (imageUrl) {
                    formattedText = `<img src="${imageUrl}" alt="${selectedText}" style="max-width: 100%;">`;
                }
                break;
        }
        
        // 替换选中的文本
        range.deleteContents();
        range.insertNode(document.createRange().createContextualFragment(formattedText));
        
        // 更新预览
        this.updatePreview();
    }
    
    // 运行内容整理工具
    runOrganizerTool(tool) {
        const editor = document.getElementById('editor-content');
        let content = editor.innerHTML;
        
        switch(tool) {
            case 'summarize':
                content = this.generateSummary(content);
                break;
            case 'categorize':
                content = this.categorizeContent(content);
                break;
            case 'extract-keywords':
                content = this.extractKeywords(content);
                break;
            case 'clean-format':
                content = this.cleanFormatting(content);
                break;
            case 'generate-outline':
                content = this.generateOutline(content);
                break;
            case 'find-relations':
                content = this.findRelations(content);
                break;
        }
        
        editor.innerHTML = content;
        this.updatePreview();
        this.showNotification(`已应用 ${tool} 工具`, 'success');
    }
    
    // 生成摘要
    generateSummary(content) {
        // 简化版的摘要生成（实际应该用更复杂的算法）
        const text = content.replace(/<[^>]*>/g, ' ');
        const sentences = text.split(/[.!?。！？]/).filter(s => s.trim().length > 0);
        
        if (sentences.length <= 3) return content;
        
        const summary = sentences.slice(0, 3).join('。') + '。';
        return `<div class="summary"><h4>📋 自动摘要</h4><p>${summary}</p></div>${content}`;
    }
    
    // 分类内容
    categorizeContent(content) {
        // 根据关键词添加分类标签
        const categories = {
            '技术': ['代码', '编程', '开发', '技术', '算法'],
            '工作': ['会议', '项目', '报告', '计划', '任务'],
            '学习': ['学习', '研究', '读书', '笔记', '知识'],
            '生活': ['生活', '日常', '感悟', '思考', '日记']
        };
        
        let detectedCategories = [];
        const text = content.toLowerCase();
        
        for (const [category, keywords] of Object.entries(categories)) {
            if (keywords.some(keyword => text.includes(keyword.toLowerCase()))) {
                detectedCategories.push(category);
            }
        }
        
        if (detectedCategories.length > 0) {
            const categoryTags = detectedCategories.map(cat => 
                `<span class="category-tag">${cat}</span>`
            ).join(' ');
            
            return `<div class="categories">📁 分类: ${categoryTags}</div>${content}`;
        }
        
        return content;
    }
    
    // 提取关键词
    extractKeywords(content) {
        const text = content.replace(/<[^>]*>/g, ' ');
        const words = text.split(/\s+/);
        
        // 简单的词频统计
        const wordCount = {};
        words.forEach(word => {
            if (word.length > 2) {
                wordCount[word] = (wordCount[word] || 0) + 1;
            }
        });
        
        // 获取出现次数最多的词
        const keywords = Object.entries(wordCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([word]) => word);
        
        if (keywords.length > 0) {
            const keywordTags = keywords.map(keyword => 
                `<span class="keyword-tag">#${keyword}</span>`
            ).join(' ');
            
            return `<div class="keywords">🔑 关键词: ${keywordTags}</div>${content}`;
        }
        
        return content;
    }
    
    // 清理格式
    cleanFormatting(content) {
        // 移除多余的HTML标签，保留基本格式
        const cleaned = content
            .replace(/<div[^>]*>/g, '\n')
            .replace(/<\/div>/g, '\n')
            .replace(/<p[^>]*>/g, '\n')
            .replace(/<\/p>/g, '\n')
            .replace(/<br\s*\/?>/g, '\n')
            .replace(/<[^>]*>/g, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
        
        return `<div style="white-space: pre-wrap;">${cleaned}</div>`;
    }
    
    // 生成大纲
    generateOutline(content) {
        // 提取标题结构
        const parser = new DOMParser();
        const doc = parser.parseFromString(content, 'text/html');
        const headings = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'));
        
        if (headings.length === 0) return content;
        
        let outline = '<div class="outline"><h4>📑 内容大纲</h4><ul>';
        
        headings.forEach(heading => {
            const level = parseInt(heading.tagName[1]);
            const indent = '  '.repeat(level - 1);
            outline += `<li style="margin-left: ${(level - 1) * 20}px">${indent}${heading.textContent}</li>`;
        });
        
        outline += '</ul></div>';
        
        return outline + content;
    }
    
    // 发现关联
    findRelations(content) {
        // 查找与其他笔记的关联
        const text = content.toLowerCase();
        let relatedNotes = [];
        
        this.notes.forEach(note => {
            if (note.id === this.currentNote?.id) return;
            
            const noteText = (note.title + ' ' + note.content).toLowerCase();
            const commonWords = this.findCommonWords(text, noteText);
            
            if (commonWords.length >= 3) {
                relatedNotes.push({
                    title: note.title,
                    id: note.id,
                    score: commonWords.length
                });
            }
        });
        
        if (relatedNotes.length > 0) {
            relatedNotes.sort((a, b) => b.score - a.score);
            
            let relations = '<div class="relations"><h4>🔗 相关笔记</h4><ul>';
            relatedNotes.slice(0, 3).forEach(note => {
                relations += `<li><a href="#" class="related-note" data-id="${note.id}">${note.title}</a></li>`;
            });
            relations += '</ul></div>';
            
            // 添加点击事件
            setTimeout(() => {
                document.querySelectorAll('.related-note').forEach(link => {
                    link.addEventListener('click', (e) => {
                        e.preventDefault();
                        const noteId = e.target.dataset.id;
                        this.openNoteById(noteId);
                    });
                });
            }, 100);
            
            return relations + content;
        }
        
        return content;
    }
    
    // 查找共同词汇
    findCommonWords(text1, text2) {
        const words1 = new Set(text1.split(/\s+/).filter(w => w.length > 3));
        const words2 = text2.split(/\s+/).filter(w => w.length > 3);
        
        return words2.filter(word => words1.has(word));
    }
    
    // 更新预览
    updatePreview() {
        const content = document.getElementById('editor-content').innerHTML;
        document.getElementById('preview-content').innerHTML = content;
    }
    
    // 更新编辑器统计
    updateEditorStats() {
        const content = document.getElementById('editor-content').textContent;
        const wordCount = this.countWords(content);
        const charCount = content.length;
        
        document.getElementById('word-count').textContent = `${wordCount} 字`;
        document.getElementById('char-count').textContent = `${charCount} 字符`;
        document.getElementById('last-saved').textContent = '刚刚';
    }
    
    // 统计字数
    countWords(text) {
        return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    }
    
    // 渲染笔记列表
    renderNotesList(notes = this.notes) {
        const container = document.getElementById('notes-container');
        const emptyState = document.getElementById('empty-state');
        
        if (notes.length === 0) {
            emptyState.style.display = 'block';
            container.innerHTML = '';
            return;
        }
        
        emptyState.style.display = 'none';
        
        container.innerHTML = notes.map(note => `
            <div class="note-card" data-id="${note.id}">
                <div class="note-card-header">
                    <h3 class="note-title">${note.title}</h3>
                    <div class="note-actions">
                        <button class="note-action-btn" onclick="knowledgeBase.editNote('${note.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="note-action-btn" onclick="knowledgeBase.deleteNote('${note.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="note-content-preview">
                    ${this.stripHtml(note.content).substring(0, 150)}...
                </div>
                <div class="note-footer">
                    <div class="note-tags">
                        ${note.tags ? note.tags.slice(0, 3).map(tag => 
                            `<span class="note-tag">${tag}</span>`
                        ).join('') : ''}
                    </div>
                    <div class="note-meta">
                        <i class="far fa-clock"></i>
                        ${this.formatDate(note.updatedAt)}
                    </div>
                </div>
            </div>
        `).join('');
        
        // 添加点击事件
        container.querySelectorAll('.note-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('.note-actions')) {
                    const noteId = card.dataset.id;
                    this.openNoteById(noteId);
                }
            });
        });
    }
    
    // 编辑笔记
    editNote(noteId) {
        event.stopPropagation();
        const note = this.notes.find(n => n.id === noteId);
        if (note) {
            this.currentNote = note;
            this.openEditor();
            this.updateEditorContent();
        }
    }
    
    // 打开笔记
    openNoteById(noteId) {
        const note = this.notes.find(n => n.id === noteId);
        if (note) {
            this.currentNote = note;
            this.openEditor();
            this.updateEditorContent();
        }
    }
    
    // 删除笔记
    deleteNote(noteId) {
        event.stopPropagation();
        
        if (confirm('确定要删除这个笔记吗？')) {
            const index = this.notes.findIndex(n => n.id === noteId);
            if (index > -1) {
                this.notes.splice(index, 1);
                this.saveData();
                this.renderNotesList();
                this.showNotification('笔记已删除', 'success');
            }
        }
    }
    
    // 渲染文件夹树
    renderFoldersTree() {
        const tree = document.getElementById('folders-tree');
        tree.innerHTML = '';
        
        this.folders.forEach(folder => {
            const folderItem = document.createElement('div');
            folderItem.className = 'folder-item';
            folderItem.innerHTML = `
                <i class="fas fa-folder" style="color: ${folder.color}"></i>
                <span>${folder.name}</span>
                <span class="folder-count">(${this.getFolderNoteCount(folder.id)})</span>
            `;
            
            folderItem.addEventListener('click', () => {
                this.filterByFolder(folder.id);
            });
            
            tree.appendChild(folderItem);
        });
    }
    
    // 按文件夹筛选
    filterByFolder(folderId) {
        const filteredNotes = this.notes.filter(note => note.folderId === folderId);
        this.renderNotesList(filteredNotes);
    }
    
    // 获取文件夹笔记数量
    getFolderNoteCount(folderId) {
        return this.notes.filter(note => note.folderId === folderId).length;
    }
    
    // 渲染标签云
    renderTagsCloud() {
        const cloud = document.getElementById('tags-cloud');
        cloud.innerHTML = '';
        
        this.tags.forEach(tag => {
            const tagElement = document.createElement('span');
            tagElement.className = 'tag';
            tagElement.textContent = `${tag.name} (${tag.count})`;
            tagElement.style.backgroundColor = tag.color;
            tagElement.style.color = 'white';
            
            tagElement.addEventListener('click', () => {
                this.filterByTag(tag.name);
            });
            
            cloud.appendChild(tagElement);
        });
    }
    
    // 按标签筛选
    filterByTag(tagName) {
        const filteredNotes = this.notes.filter(note => 
            note.tags && note.tags.includes(tagName)
        );
        this.renderNotesList(filteredNotes);
    }
    
    // 渲染模板网格
    renderTemplatesGrid() {
        const grid = document.getElementById('templates-grid');
        grid.innerHTML = '';
        
        this.templates.forEach(template => {
            const templateCard = document.createElement('div');
            templateCard.className = 'template-card';
            templateCard.innerHTML = `
                <div class="template-header">
                    <h4>${template.name}</h4>
                    <span class="template-category">${template.category}</span>
                </div>
                <div class="template-preview">
                    ${template.content.substring(0, 100)}...
                </div>
                <button class="btn-use-template" data-id="${template.id}">
                    使用模板
                </button>
            `;
            
            grid.appendChild(templateCard);
        });
        
        // 添加模板使用事件
        document.querySelectorAll('.btn-use-template').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const templateId = e.target.dataset.id;
                this.useTemplate(templateId);
            });
        });
    }
    
    // 使用模板
    useTemplate(templateId) {
        const template = this.templates.find(t => t.id === templateId);
        if (template) {
            this.createNewNote();
            document.getElementById('editor-content').innerHTML = template.content;
            this.updatePreview();
            this.showNotification(`已应用"${template.name}"模板`, 'success');
        }
    }
    
    // 生成知识图谱
    generateKnowledgeGraph() {
        const canvas = document.getElementById('knowledge-graph');
        const ctx = canvas.getContext('2d');
        
        // 设置画布大小
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = 400;
        
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 生成节点数据
        const nodes = this.generateGraphNodes();
        const edges = this.generateGraphEdges(nodes);
        
        // 绘制节点
        nodes.forEach(node => {
            // 绘制圆形节点
            ctx.beginPath();
            ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
            ctx.fillStyle = node.color;
            ctx.fill();
            ctx.strokeStyle = '#374151';
            ctx.stroke();
            
            // 绘制标签
            ctx.fillStyle = '#374151';
            ctx.font = '12px Noto Sans SC';
            ctx.textAlign = 'center';
            ctx.fillText(node.label, node.x, node.y + node.radius + 15);
        });
        
        // 绘制边
        edges.forEach(edge => {
            ctx.beginPath();
            ctx.moveTo(edge.from.x, edge.from.y);
            ctx.lineTo(edge.to.x, edge.to.y);
            ctx.strokeStyle = '#d1d5db';
            ctx.lineWidth = 1;
            ctx.stroke();
        });
        
        // 更新统计信息
        document.getElementById('node-count').textContent = nodes.length;
        document.getElementById('edge-count').textContent = edges.length;
        document.getElementById('relation-count').textContent = this.calculateRelations(nodes, edges);
    }
    
    // 生成图谱节点
    generateGraphNodes() {
        const nodes = [];
        const centerX = 400;
        const centerY = 200;
        const radius = 150;
        
        // 添加中心节点（当前笔记）
        if (this.currentNote) {
            nodes.push({
                id: this.currentNote.id,
                label: this.currentNote.title.substring(0, 10),
                x: centerX,
                y: centerY,
                radius: 20,
                color: '#4f46e5'
            });
        }
        
        // 添加相关笔记节点
        const relatedNotes = this.getRelatedNotes();
        const angleStep = (Math.PI * 2) / Math.max(relatedNotes.length, 1);
        
        relatedNotes.forEach((note, index) => {
            const angle = angleStep * index;
            nodes.push({
                id: note.id,
                label: note.title.substring(0, 10),
                x: centerX + Math.cos(angle) * radius,
                y: centerY + Math.sin(angle) * radius,
                radius: 15,
                color: this.getRandomColor()
            });
        });
        
        // 添加标签节点
        const currentTags = this.currentNote?.tags || [];
        currentTags.forEach((tag, index) => {
            const angle = angleStep * index + Math.PI / 4;
            nodes.push({
                id: 'tag_' + tag,
                label: tag,
                x: centerX + Math.cos(angle) * (radius * 0.6),
                y: centerY + Math.sin(angle) * (radius * 0.6),
                radius: 10,
                color: '#10b981'
            });
        });
        
        return nodes;
    }
    
    // 生成图谱边
    generateGraphEdges(nodes) {
        const edges = [];
        const centerNode = nodes.find(n => n.color === '#4f46e5');
        
        if (!centerNode) return edges;
        
        // 连接中心节点到其他节点
        nodes.forEach(node => {
            if (node.id !== centerNode.id) {
                edges.push({
                    from: centerNode,
                    to: node,
                    strength: 0.5
                });
            }
        });
        
        return edges;
    }
    
    // 获取相关笔记
    getRelatedNotes() {
        if (!this.currentNote) return [];
        
        const currentText = (this.currentNote.title + ' ' + this.currentNote.content).toLowerCase();
        const related = [];
        
        this.notes.forEach(note => {
            if (note.id === this.currentNote.id) return;
            
            const noteText = (note.title + ' ' + note.content).toLowerCase();
            const commonWords = this.findCommonWords(currentText, noteText);
            
            if (commonWords.length >= 2) {
                related.push({
                    ...note,
                    relevance: commonWords.length
                });
            }
        });
        
        return related.sort((a, b) => b.relevance - a.relevance).slice(0, 5);
    }
    
    // 计算关联数
    calculateRelations(nodes, edges) {
        return edges.length;
    }
    
    // 获取随机颜色
    getRandomColor() {
        const colors = [
            '#3b82f6', '#10b981', '#f59e0b', '#ef4444', 
            '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    // 更新统计信息
    updateStatistics() {
        const totalWords = this.notes.reduce((sum, note) => sum + (note.wordCount || 0), 0);
        
        document.getElementById('total-notes').textContent = this.notes.length;
        document.getElementById('total-words').textContent = totalWords.toLocaleString();
        document.getElementById('total-tags').textContent = this.tags.length;
        
        const storageSize = this.getStorageSize();
        document.getElementById('storage-used').textContent = `${storageSize} KB`;
    }
    
    // 更新笔记数量
    updateNotesCount() {
        // 这个方法可以在添加/删除笔记时更新统计
    }
    
    // 显示存储信息模态框
    showStorageInfoModal() {
        document.getElementById('storage-info-modal').style.display = 'flex';
        this.showStorageInfo();
    }
    
    // 隐藏模态框
    hideModal() {
        document.getElementById('storage-info-modal').style.display = 'none';
    }
    
    // 显示存储信息
    showStorageInfo() {
        this.displayStoragePath();
    }
    
    // 复制存储路径
    copyStoragePath() {
        const path = document.getElementById('storage-path').textContent;
        navigator.clipboard.writeText(path).then(() => {
            this.showNotification('路径已复制到剪贴板', 'success');
        });
    }
    
    // 打开存储文件夹
    openStorageFolder() {
        this.showNotification('在浏览器中，数据存储在IndexedDB/LocalStorage中', 'info');
        
        // 提供导出选项
        this.exportDataAsJSON();
    }
    
    // 备份数据
    backupData() {
        const data = this.getStorageData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `knowledge-base-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showNotification('数据备份已下载', 'success');
    }
    
    // 导出数据为JSON
    exportDataAsJSON() {
        this.backupData(); // 备份和导出功能相同
    }
    
    // 导入数据
    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    
                    // 验证数据格式
                    if (data.notes && data.folders) {
                        // 合并数据（避免覆盖现有数据）
                        this.notes = [...this.notes, ...data.notes];
                        this.folders = [...this.folders, ...data.folders];
                        this.tags = [...this.tags, ...data.tags || []];
                        
                        // 保存
                        this.saveData();
                        
                        // 重新加载
                        this.loadAllData();
                        
                        this.showNotification('数据导入成功', 'success');
                    } else {
                        this.showNotification('数据格式错误', 'error');
                    }
                } catch (error) {
                    this.showNotification('导入失败：' + error.message, 'error');
                }
            };
            
            reader.readAsText(file);
        };
        
        input.click();
    }
    
    // 显示通知
    showNotification(message, type = 'info') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        // 添加到页面
        document.body.appendChild(notification);
        
        // 显示动画
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // 3秒后移除
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
        
        // 添加样式
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                .notification {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: white;
                    padding: 15px 20px;
                    border-radius: 8px;
                    box-shadow: 0 5px 15px rgba(0,0,0,0.1);
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    z-index: 1000;
                    transform: translateX(100%);
                    opacity: 0;
                    transition: all 0.3s ease;
                }
                .notification.show {
                    transform: translateX(0);
                    opacity: 1;
                }
                .notification-success {
                    border-left: 4px solid #10B981;
                }
                .notification-error {
                    border-left: 4px solid #EF4444;
                }
                .notification-info {
                    border-left: 4px solid #3B82F6;
                }
                .notification i {
                    font-size: 20px;
                }
                .notification-success i { color: #10B981; }
                .notification-error i { color: #EF4444; }
                .notification-info i { color: #3B82F6; }
            `;
            document.head.appendChild(style);
        }
    }
    
    // 工具函数
    stripHtml(html) {
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        return tmp.textContent || tmp.innerText || '';
    }
    
    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 60) {
            return `${diffMins}分钟前`;
        } else if (diffHours < 24) {
            return `${diffHours}小时前`;
        } else if (diffDays < 7) {
            return `${diffDays}天前`;
        } else {
            return date.toLocaleDateString('zh-CN');
        }
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.knowledgeBase = new KnowledgeBaseManager();
});
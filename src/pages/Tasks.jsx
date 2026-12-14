/**
 * Tasks Views Screen Collection
 *
 * Implements 4 key task management interfaces:
 * 1. TaskList: Filterable list with tab categories (Open, Overdue, Due Today, In Review, Completed)
 * 2. Board: Drag-and-drop 6-column Kanban board with live column dropping
 * 3. Calendar: Month-view task scheduling grid organized by due dates
 * 4. TeamWorkload: Team member workload distribution metrics & upcoming deadlines
 */
import {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {useSearchParams} from "react-router-dom";
import { LetterFilterPopover, filterByLetterSelection, scrollAndHighlightLabel } from "../components/LetterFilterPopover.jsx";
import {appStore, emitStoreChange, showErrorToast, showToast} from "../store/appStore.js";
import {fetchTasksPage} from "../services/httpApi.js";
import {API} from "../services/api.js";
import {Icon} from "../components/Icon.jsx";
import {
    BOARD_COLS,
    can,
    canChangeTaskStatus,
    formatDateToISO,
    formatShortDisplayDate,
    getActiveUsers,
    getMyTasks,
    getProjectNameById,
    getTaskById,
    getTasksByCurrentScope,
    getTaskStatusClass,
    getTaskStatusOptionClass,
    getTeamUsers,
    getTodayISO,
    getUserById,
    getUserNameById,
    hasTeamView,
    isCurrentUserAdmin,
    isCurrentUserSuperAdmin,
    isTaskAssignedToUser,
    isTaskOpen,
    isTaskOverdue,
    pluralize,
    PRIORITIES,
    PRIORITY_BADGE_CLASSES,
    sortTasks,
    STATUS_HEX_COLORS,
    STATUSES,
    TASK_STATUS_BADGE_CLASSES
} from "../utils/helpers.js";
import {navigateToDetail} from "../routes/navigation.js";
import {safeRefresh} from "../services/sync.js";
import {
    AccessDeniedBox,
    AssigneeAvatarStack,
    Avatar,
    Badge,
    EmptyStateBox,
    ScopeSegmentedControl,
    TaskTable,
    PaginationControls
} from "../components/ui.jsx";
import {askDeleteTask, openTask} from "../components/forms/TaskForm.jsx";

const updateTaskFilters = patch => {
    Object.assign(appStore.taskFilters, patch);
    emitStoreChange();
};

/* ==========================================================================
   1. TASK LIST VIEW
   ========================================================================== */

function getTaskListTabs() {
    const today = getTodayISO();
    const nextWeek = formatDateToISO(new Date(Date.now() + 7 * 864e5));

    return [
        {id: "all", label: "All", filterFn: () => true},
        {id: "open", label: "Open", filterFn: isTaskOpen},
        {id: "overdue", label: "Overdue", filterFn: isTaskOverdue},
        {
            id: "today",
            label: "Due today",
            filterFn: task => isTaskOpen(task) && String(task.due || "").slice(0, 10) === today
        },
        {
            id: "week",
            label: "Next 7 days",
            filterFn: task => isTaskOpen(task) && task.due && task.due >= today && task.due <= nextWeek
        },
        {
            id: "review",
            label: "In review",
            filterFn: task => task.status === "Review"
        },
        {
            id: "completed",
            label: "Completed",
            filterFn: task => task.status === "Completed"
        }
    ];
}

const TASKS_PER_PAGE = 25;

function applyDueDateSort(tasks, dueSort) {
    if (dueSort === "none") {
        return sortTasks(tasks.filter(t => !t.due));
    }
    if (dueSort === "asc" || dueSort === "desc") {
        return [...tasks].sort((a, b) => {
            if (!a.due && !b.due) return 0;
            if (!a.due) return 1;
            if (!b.due) return -1;
            return dueSort === "asc"
                ? String(a.due).localeCompare(String(b.due))
                : String(b.due).localeCompare(String(a.due));
        });
    }
    return sortTasks(tasks);
}

function DueDateSortControls({ value, onChange }) {
    const [tip, setTip] = useState(null);
    const toggle = mode => onChange(value === mode ? "" : mode);
    const thumbIndex = value === "asc" ? 1 : value === "desc" ? 2 : value === "none" ? 3 : 0;
    const showTip = (e, text) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const rightAlign = centerX + 85 > window.innerWidth;
        setTip({
            text,
            x: rightAlign ? undefined : Math.max(80, centerX),
            y: rect.top - 9,
            rightAlign
        });
    };
    const hideTip = () => setTip(null);
    return (
        <div
            role="radiogroup"
            aria-label="Due Date Filter Toggle"
            style={{"--thumb-index": thumbIndex}}
            className="neu-track"
        >
            <span aria-hidden="true" className="neu-thumb"/>
            <button
                type="button"
                role="radio"
                aria-label="Default order (reset due date filter)"
                aria-checked={!value}
                className={`neu-option-btn${!value ? " is-active" : ""}`}
                onClick={() => onChange("")}
                onMouseEnter={e => showTip(e, "Default order (all tasks)")}
                onMouseLeave={hideTip}
                onFocus={e => showTip(e, "Default order (all tasks)")}
                onBlur={hideTip}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="8" y1="2.5" x2="8" y2="6.5"/>
                    <line x1="16" y1="2.5" x2="16" y2="6.5"/>
                    <rect x="3.5" y="5" width="17" height="15.5" rx="3"/>
                    <line x1="3.5" y1="9.5" x2="20.5" y2="9.5"/>
                    <circle cx="8.2" cy="15" r="1.2" fill="currentColor" stroke="none"/>
                    <circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none"/>
                    <circle cx="15.8" cy="15" r="1.2" fill="currentColor" stroke="none"/>
                </svg>
            </button>
            <button
                type="button"
                role="radio"
                aria-label="Earliest due date first"
                aria-checked={value === "asc"}
                className={`neu-option-btn${value === "asc" ? " is-active" : ""}`}
                onClick={() => toggle("asc")}
                onMouseEnter={e => showTip(e, "Earliest due date first")}
                onMouseLeave={hideTip}
                onFocus={e => showTip(e, "Earliest due date first")}
                onBlur={hideTip}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/>
                    <path d="M3.5 9.5h17"/>
                    <path d="M8 2.5v3.5"/>
                    <path d="M16 2.5v3.5"/>
                    <path d="m8 17 3-3 2 2 3.5-3.5"/>
                    <path d="M14 12.5h2.5V15"/>
                </svg>
            </button>
            <button
                type="button"
                role="radio"
                aria-label="Latest due date first"
                aria-checked={value === "desc"}
                className={`neu-option-btn${value === "desc" ? " is-active" : ""}`}
                onClick={() => toggle("desc")}
                onMouseEnter={e => showTip(e, "Latest due date first")}
                onMouseLeave={hideTip}
                onFocus={e => showTip(e, "Latest due date first")}
                onBlur={hideTip}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/>
                    <path d="M3.5 9.5h17"/>
                    <path d="M8 2.5v3.5"/>
                    <path d="M16 2.5v3.5"/>
                    <path d="m8 12.5 3 3 2-2 3.5 3.5"/>
                    <path d="M14 17h2.5v-2.5"/>
                </svg>
            </button>
            <button
                type="button"
                role="radio"
                aria-label="Tasks with no due date"
                aria-checked={value === "none"}
                className={`neu-option-btn${value === "none" ? " is-active" : ""}`}
                onClick={() => toggle("none")}
                onMouseEnter={e => showTip(e, "Tasks with no due date")}
                onMouseLeave={hideTip}
                onFocus={e => showTip(e, "Tasks with no due date")}
                onBlur={hideTip}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/>
                    <path d="M3.5 9.5h17"/>
                    <path d="M8 2.5v3.5"/>
                    <path d="M16 2.5v3.5"/>
                    <path d="m9.7 12.7 4.6 4.6"/>
                    <path d="m14.3 12.7-4.6 4.6"/>
                </svg>
            </button>
            {tip ? createPortal(
                <div
                    role="tooltip"
                    className="neu-tooltip-floating"
                    style={tip.rightAlign
                        ? {right: 12, top: tip.y, transform: "translateY(-100%)"}
                        : {left: tip.x, top: tip.y}}
                >
                    {tip.text}
                </div>,
                document.body
            ) : null}
        </div>
    );
}

export function TaskList({scope}) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [taskPage, setTaskPage] = useState(1);
    const taskFilters = appStore.taskFilters;
    const currentUser = appStore.currentUser;
    const [searchInputText, setSearchInputText] = useState(() => searchParams.get("q") || taskFilters.searchQuery || "");
    const [dueSort, setDueSort] = useState(() => searchParams.get("due") || "");
    const [letterFilter, setLetterFilter] = useState(() => {
        const raw = searchParams.get("letters");
        return raw ? raw.split(",").filter(Boolean) : [];
    });
    const [letterMode, setLetterMode] = useState(() => searchParams.get("lmode") || "filter");

    // Hydrate appStore.taskFilters from URL query params on mount
    useEffect(() => {
        const patch = {};
        const q = searchParams.get("q");
        const project = searchParams.get("project");
        const assignee = searchParams.get("assignee");
        const priority = searchParams.get("priority");
        const status = searchParams.get("status");
        if (q !== null) patch.searchQuery = q;
        if (project !== null) patch.projectFilter = project;
        if (assignee !== null) patch.assigneeFilter = assignee;
        if (priority !== null) patch.priorityFilter = priority;
        if (status !== null) patch.statusFilter = status;
        if (Object.keys(patch).length > 0) {
            Object.assign(appStore.taskFilters, patch);
            emitStoreChange();
        }
    }, []);

    // Sync filter state to URL query params
    useEffect(() => {
        const next = new URLSearchParams();
        if (taskFilters.searchQuery) next.set("q", taskFilters.searchQuery);
        if (taskFilters.projectFilter) next.set("project", taskFilters.projectFilter);
        if (taskFilters.assigneeFilter) next.set("assignee", String(taskFilters.assigneeFilter));
        if (taskFilters.priorityFilter) next.set("priority", taskFilters.priorityFilter);
        if (taskFilters.statusFilter) next.set("status", taskFilters.statusFilter);
        if (dueSort) next.set("due", dueSort);
        if (letterFilter.length > 0) next.set("letters", letterFilter.join(","));
        if (letterMode && letterMode !== "filter") next.set("lmode", letterMode);
        setSearchParams(next, { replace: true });
    }, [
        taskFilters.searchQuery,
        taskFilters.projectFilter,
        taskFilters.assigneeFilter,
        taskFilters.priorityFilter,
        taskFilters.statusFilter,
        dueSort,
        letterFilter,
        letterMode,
        setSearchParams
    ]);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [filtersClosing, setFiltersClosing] = useState(false);
    const filtersPopoverRef = useRef(null);
    const filtersCloseTimerRef = useRef(null);

    const openFiltersSheet = () => {
        if (filtersCloseTimerRef.current) {
            clearTimeout(filtersCloseTimerRef.current);
            filtersCloseTimerRef.current = null;
        }
        setFiltersClosing(false);
        setFiltersOpen(true);
    };

    const closeFiltersSheet = () => {
        if (!filtersOpen || filtersClosing) return;
        setFiltersClosing(true);
        filtersCloseTimerRef.current = setTimeout(() => {
            setFiltersOpen(false);
            setFiltersClosing(false);
            filtersCloseTimerRef.current = null;
        }, 200);
    };

    useEffect(() => {
        return () => {
            if (filtersCloseTimerRef.current) clearTimeout(filtersCloseTimerRef.current);
        };
    }, []);

    useEffect(() => {
        if (!filtersOpen) return;
        const handleOutside = event => {
            if (filtersPopoverRef.current && !filtersPopoverRef.current.contains(event.target)) {
                closeFiltersSheet();
            }
        };
        const handleKey = event => {
            if (event.key === "Escape") closeFiltersSheet();
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleKey);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleKey);
        };
    }, [filtersOpen, filtersClosing]);
    const letterFilterMountedRef = useRef(false);

    useEffect(() => {
        if (scope !== "all") return;
        if (!letterFilterMountedRef.current) {
            letterFilterMountedRef.current = true;
            if (letterFilter.length === 0) return;
        }
        if (letterMode !== "filter") return;
        const letters = letterFilter.join(",");
        fetchTasksPage(1, 50, letters ? { letters } : {}).then(res => {
            if (res?.tasks) {
                appStore.database.tasks = res.tasks;
                appStore.database.tasksPagination = res.pagination;
                if (res.availableLetters) {
                    appStore.database.tasksAvailableLetters = res.availableLetters;
                }
                setTaskPage(1);
                emitStoreChange();
            }
        }).catch(() => {});
    }, [scope, letterFilter, letterMode]);
    const debounceTimerRef = useRef(null);

    const baseTasks =
        scope === "all"
            ? appStore.database.tasks || []
            : scope === "byMe"
                ? (appStore.database.tasks || []).filter(task => task.createdById === currentUser.id)
                : getMyTasks();

    const tabsList = getTaskListTabs();
    const activeTabConfig = tabsList.find(tab => tab.id === taskFilters.activeTab) || tabsList[0];

    const filteredTasks = baseTasks
        .filter(activeTabConfig.filterFn)
        .filter(task => {
            if (taskFilters.projectFilter && task.project !== taskFilters.projectFilter) return false;
            if (taskFilters.priorityFilter && task.priority !== taskFilters.priorityFilter) return false;
            if (taskFilters.statusFilter && task.status !== taskFilters.statusFilter) return false;
            if (taskFilters.assigneeFilter && !isTaskAssignedToUser(task, taskFilters.assigneeFilter)) return false;

            if (taskFilters.searchQuery) {
                const searchableHaystack = [
                    task.id,
                    task.title,
                    task.description,
                    task.categoryLabel,
                    (task.tags || []).join(" "),
                    (task.assigneeIds || []).map(getUserNameById).join(" ")
                ]
                    .join(" ")
                    .toLowerCase();

                if (!searchableHaystack.includes(taskFilters.searchQuery.toLowerCase())) {
                    return false;
                }
            }
            return true;
        });

    const isAnyFilterActive = Boolean(
        taskFilters.projectFilter ||
        taskFilters.priorityFilter ||
        taskFilters.statusFilter ||
        taskFilters.assigneeFilter ||
        taskFilters.searchQuery
    );

    const availableProjects = (appStore.database.projects || []).filter(project =>
        baseTasks.some(task => task.project === project.id)
    );

    const availablePeople =
        scope !== "mine" && hasTeamView()
            ? isCurrentUserAdmin() || currentUser.seesAllTasks
                ? getActiveUsers()
                : getTeamUsers()
            : [];

    const handleSearchChange = textValue => {
        setSearchInputText(textValue);
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(() => {
            updateTaskFilters({searchQuery: textValue.trim()});
        }, 280);
    };

    return (
        <>
            <div className="page-head">
                <div className="tabs">
                    {tabsList.map(tabItem => (
                        <button
                            key={tabItem.id}
                            className={"tab " + (tabItem.id === activeTabConfig.id ? "active" : "")}
                            data-tab={tabItem.id}
                            onClick={() => updateTaskFilters({activeTab: tabItem.id})}
                        >
                            {tabItem.label}
                            <span className="n">{baseTasks.filter(tabItem.filterFn).length}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="card">
                <div className="card-head filters">
                    <div className="gsearch" style={{width: "auto", flex: 1, minWidth: 180}}>
                        <Icon name="search"/>
                        <input
                            id="tSearch"
                            placeholder="Filter by title, tag, ID, person..."
                            value={searchInputText}
                            autoComplete="off"
                            maxLength={80}
                            onChange={event => handleSearchChange(event.target.value)}
                        />
                        {searchInputText ? (
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                aria-label="Clear search"
                                style={{padding: "2px 6px", minWidth: "auto"}}
                                onClick={() => handleSearchChange("")}
                            >
                                <Icon name="x"/>
                            </button>
                        ) : null}
                    </div>

                    <div className="tf-wrap" ref={filtersPopoverRef}>
                        <button
                            type="button"
                            className={`btn btn-ghost btn-sm tf-trigger${filtersOpen && !filtersClosing ? " is-open" : ""}`}
                            aria-expanded={filtersOpen && !filtersClosing}
                            aria-haspopup="dialog"
                            onClick={() => (filtersOpen && !filtersClosing ? closeFiltersSheet() : openFiltersSheet())}
                        >
                            <Icon name="filter"/>
                            <span>Filters</span>
                            {(taskFilters.projectFilter || taskFilters.assigneeFilter || taskFilters.priorityFilter || taskFilters.statusFilter || letterFilter.length > 0) ? (
                                <span className="tf-badge">
                                    {[
                                        Boolean(taskFilters.projectFilter),
                                        Boolean(taskFilters.assigneeFilter),
                                        Boolean(taskFilters.priorityFilter),
                                        Boolean(taskFilters.statusFilter),
                                        letterFilter.length > 0
                                    ].filter(Boolean).length}
                                </span>
                            ) : null}
                        </button>

                        {filtersOpen ? (
                            <div className={`tf-sheet${filtersClosing ? " out" : ""}`} role="dialog" aria-label="Task filters">
                                <div className="tf-sheet-head">
                                    <span className="tf-sheet-title">Filters</span>
                                    <div className="tf-sheet-actions">
                                        {(isAnyFilterActive || letterFilter.length > 0) ? (
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm"
                                                id="clrF"
                                                onClick={() => {
                                                    setSearchInputText("");
                                                    setLetterFilter([]);
                                                    updateTaskFilters({
                                                        searchQuery: "",
                                                        projectFilter: "",
                                                        assigneeFilter: "",
                                                        priorityFilter: "",
                                                        statusFilter: ""
                                                    });
                                                }}
                                            >
                                                <Icon name="x"/> Clear
                                            </button>
                                        ) : null}
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-sm tf-close"
                                            aria-label="Close filters"
                                            onClick={closeFiltersSheet}
                                        >
                                            <Icon name="x"/>
                                        </button>
                                    </div>
                                </div>

                                <div className="tf-sheet-body">
                                    <div className="tf-field">
                                        <label className="tf-label" htmlFor="fProj">Project</label>
                                        <select
                                            className="i sel"
                                            id="fProj"
                                            value={taskFilters.projectFilter}
                                            onChange={event => updateTaskFilters({projectFilter: event.target.value})}
                                        >
                                            <option value="">All projects</option>
                                            {[...availableProjects]
                                                .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
                                                .map(project => (
                                                    <option key={project.id} value={project.id}>
                                                        {project.name}
                                                    </option>
                                                ))}
                                        </select>
                                    </div>

                                    {availablePeople.length ? (
                                        <div className="tf-field">
                                            <label className="tf-label" htmlFor="fAss">Assignee</label>
                                            <select
                                                className="i sel"
                                                id="fAss"
                                                value={String(taskFilters.assigneeFilter)}
                                                onChange={event => updateTaskFilters({assigneeFilter: event.target.value})}
                                            >
                                                <option value="">Everyone</option>
                                                {currentUser?.id ? (
                                                    <option value={currentUser.id}>Me</option>
                                                ) : null}
                                                {[...availablePeople]
                                                    .filter(person => String(person.id) !== String(currentUser?.id))
                                                    .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
                                                    .map(person => (
                                                        <option key={person.id} value={person.id}>
                                                            {person.name}
                                                        </option>
                                                    ))}
                                            </select>
                                        </div>
                                    ) : null}

                                    <div className="tf-field">
                                        <label className="tf-label" htmlFor="fPrio">Priority</label>
                                        <select
                                            className={`i sel ${taskFilters.priorityFilter ? `sel-prio-${taskFilters.priorityFilter.toLowerCase()}` : ""}`}
                                            id="fPrio"
                                            value={taskFilters.priorityFilter}
                                            onChange={event => updateTaskFilters({priorityFilter: event.target.value})}
                                        >
                                            <option value="">Any priority</option>
                                            {PRIORITIES.map(priority => (
                                                <option key={priority} value={priority}>{priority}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="tf-field">
                                        <label className="tf-label" htmlFor="fStatus">Status</label>
                                        <select
                                            className={`i sel ${taskFilters.statusFilter ? getTaskStatusClass(taskFilters.statusFilter) : ""}`}
                                            id="fStatus"
                                            style={taskFilters.statusFilter ? {fontWeight: 650} : undefined}
                                            value={taskFilters.statusFilter}
                                            onChange={event => updateTaskFilters({statusFilter: event.target.value})}
                                        >
                                            <option value="">Any status</option>
                                            {STATUSES.map(status => (
                                                <option key={status} className={getTaskStatusOptionClass(status)}>{status}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="tf-field">
                                        <span className="tf-label">Letters</span>
                                        <LetterFilterPopover
                                            items={scope === "all"
                                                ? applyDueDateSort(filteredTasks, dueSort).slice((taskPage - 1) * TASKS_PER_PAGE, taskPage * TASKS_PER_PAGE)
                                                : applyDueDateSort(filteredTasks, dueSort)}
                                            availableLetters={scope === "all" && letterMode === "filter" ? appStore.database.tasksAvailableLetters : null}
                                            getLabel={t => t.title || t.code || ""}
                                            selectedLetters={letterFilter}
                                            onChangeSelectedLetters={setLetterFilter}
                                            mode={letterMode}
                                            onChangeMode={setLetterMode}
                                            onJumpToItem={scope === "all" ? undefined : target => {
                                                const sorted = applyDueDateSort(filteredTasks, dueSort);
                                                const idx = sorted.findIndex(t => t.id === target.id);
                                                if (idx >= 0) {
                                                    const targetPage = Math.floor(idx / TASKS_PER_PAGE) + 1;
                                                    if (targetPage !== taskPage) {
                                                        setTaskPage(targetPage);
                                                    }
                                                    setTimeout(() => scrollAndHighlightLabel(target.title || target.code || ""), 60);
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </div>

                    <DueDateSortControls value={dueSort} onChange={setDueSort}/>

                    <span className="muted" style={{fontSize: 12, marginLeft: "auto"}}>
            {pluralize(filteredTasks.length, "task")}
          </span>
                </div>

                <TaskTable
                    list={applyDueDateSort(filterByLetterSelection(filteredTasks, letterFilter, letterMode, t => t.title || t.code || ""), dueSort).slice((taskPage - 1) * TASKS_PER_PAGE, taskPage * TASKS_PER_PAGE)}
                    opts={{
                        emptyTitle: isAnyFilterActive ? "No tasks match these filters" : "No tasks here yet",
                        emptySub: isAnyFilterActive ? "Try clearing the filters" : "Use Create Task to add one"
                    }}
                    onEdit={taskId => openTask(taskId)}
                    onDel={askDeleteTask}
                />
                {scope === "all" && (appStore.tasksPagination || appStore.database?.tasksPagination)?.last_page > 1 ? (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                        <span className="muted" style={{ fontSize: 12.5 }}>
                            Page {(appStore.tasksPagination || appStore.database?.tasksPagination).current_page} of {(appStore.tasksPagination || appStore.database?.tasksPagination).last_page} ({(appStore.tasksPagination || appStore.database?.tasksPagination).total} total tasks)
                        </span>
                        <PaginationControls
                            page={(appStore.tasksPagination || appStore.database?.tasksPagination).current_page}
                            pages={(appStore.tasksPagination || appStore.database?.tasksPagination).last_page}
                            onPage={async (nextPage) => {
                                const res = await fetchTasksPage(nextPage);
                                appStore.tasks = res.tasks;
                                appStore.tasksPagination = res.pagination;
                                if (appStore.database) {
                                    appStore.database.tasks = res.tasks;
                                    appStore.database.tasksPagination = res.pagination;
                                }
                                emitStoreChange();
                                window.scrollTo(0, 0);
                            }}
                        />
                    </div>
                ) : filteredTasks.length > TASKS_PER_PAGE ? (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                        <span className="muted" style={{ fontSize: 12.5 }}>
                            Showing {(taskPage - 1) * TASKS_PER_PAGE + 1}–{Math.min(taskPage * TASKS_PER_PAGE, filteredTasks.length)} of {filteredTasks.length}
                        </span>
                        <PaginationControls
                            page={taskPage}
                            pages={Math.ceil(filteredTasks.length / TASKS_PER_PAGE)}
                            onPage={(nextPage) => {
                                setTaskPage(nextPage);
                                window.scrollTo(0, 0);
                            }}
                        />
                    </div>
                ) : null}
            </div>
        </>
    );
}

/* ==========================================================================
   2. TEAM WORKLOAD VIEW
   ========================================================================== */

export function TeamWorkload() {
    const [workloadData, setWorkloadData] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        if (can.workload()) {
            API.workload().then(
                data => setWorkloadData(data),
                error => {
                    if (!error.silent) setErrorMessage(error.message);
                }
            );
        }
    }, [appStore.refreshTick]);

    if (!can.workload()) {
        return <AccessDeniedBox message="You do not have permission to see workload."/>;
    }
    if (errorMessage) {
        return <AccessDeniedBox message={errorMessage}/>;
    }
    if (!workloadData) {
        return (
            <div className="card">
                <div className="card-body">
                    <div className="sk sk-card"/>
                    <div className="sk sk-card"/>
                </div>
            </div>
        );
    }

    const people = workloadData.people || [];
    const scopeExplanation =
        workloadData.scope === "all"
            ? "Everyone in the company"
            : workloadData.scope === "team"
                ? `${pluralize(people.length, "person")}: you and the people who report to you`
                : "Your own workload";

    const aggregateTotals = people.reduce(
        (accum, person) => {
            accum.assigned += person.assigned;
            accum.pending += person.pending;
            accum.inProgress += person.inProgress;
            accum.completed += person.completed;
            accum.overdue += person.overdue;
            accum.dueSoon += person.dueSoon;
            return accum;
        },
        {assigned: 0, pending: 0, inProgress: 0, completed: 0, overdue: 0, dueSoon: 0}
    );

    const WorkloadStatBox = ({count, label, className}) => (
        <div className={"wl-stat" + (className ? " " + className : "")}>
            <b>{count}</b>
            <span>{label}</span>
        </div>
    );

    return (
        <>
            <div className="page-head">
                <span className="info">{scopeExplanation}</span>
            </div>

            {people.length > 1 ? (
                <div className="wl-sum card" style={{marginBottom: 14}}>
                    <div className="card-body wl-row">
                        <WorkloadStatBox count={aggregateTotals.assigned} label="Assigned"/>
                        <WorkloadStatBox count={aggregateTotals.pending} label="Pending"/>
                        <WorkloadStatBox count={aggregateTotals.inProgress} label="In progress"/>
                        <WorkloadStatBox count={aggregateTotals.completed} label="Completed" className="ok"/>
                        <WorkloadStatBox
                            count={aggregateTotals.overdue}
                            label="Overdue"
                            className={aggregateTotals.overdue ? "bad" : ""}
                        />
                        <WorkloadStatBox count={aggregateTotals.dueSoon} label="Due in 7 days"/>
                    </div>
                </div>
            ) : null}

            {people.length ? (
                <div className="grid-3">
                    {people.map(person => {
                        const userEntity = getUserById(person.id) || {id: person.id, name: person.name};
                        const canAssignToUser =
                            (appStore.database.assignable || []).includes(person.id) && can.createTask();

                        return (
                            <div key={person.id} className="card">
                                <div
                                    className="card-head clickable"
                                    data-user={person.id}
                                    onClick={() => navigateToDetail("user", person.id)}
                                >
                                    <Avatar user={userEntity} isOnline={Boolean(userEntity.online)}/>
                                    <div style={{minWidth: 0}}>
                                        <h3>
                                            {person.name}
                                            {person.id === appStore.currentUser?.id ? (
                                                <>
                                                    {" "}
                                                    <span className="muted" style={{fontWeight: 500}}>
                            (you)
                          </span>
                                                </>
                                            ) : null}
                                        </h3>
                                        <div className="sub">{person.designation}</div>
                                    </div>
                                    <div className="right">
                                        {person.overdue ? (
                                            <span className="badge b-red">{person.overdue} overdue</span>
                                        ) : null}
                                        <span className="pill">
                      {person.pending + person.inProgress + person.waiting} open
                    </span>
                                    </div>
                                </div>

                                <div className="card-body" style={{paddingTop: 6}}>
                                    <div className="wl-row">
                                        <WorkloadStatBox count={person.assigned} label="Assigned"/>
                                        <WorkloadStatBox count={person.pending} label="Pending"/>
                                        <WorkloadStatBox count={person.inProgress} label="In progress"/>
                                        <WorkloadStatBox count={person.completed} label="Completed" className="ok"/>
                                        <WorkloadStatBox
                                            count={person.overdue}
                                            label="Overdue"
                                            className={person.overdue ? "bad" : ""}
                                        />
                                    </div>

                                    <div className="muted" style={{fontSize: 11.5, margin: "10px 0 4px"}}>
                                        Upcoming deadlines
                                        {person.dueSoon ? <> &middot; {person.dueSoon} due in the next 7 days</> : null}
                                    </div>

                                    <div className="mini-list">
                                        {person.upcoming.length ? (
                                            person.upcoming.map(task => {
                                                const isLate = task.due < getTodayISO();
                                                return (
                                                    <div
                                                        key={task.id}
                                                        className="mini-item clickable"
                                                        data-task={task.id}
                                                        onClick={() => navigateToDetail("task", task.id)}
                                                    >
                                                        <div style={{minWidth: 0, flex: 1}}>
                                                            <div
                                                                className={"t ellipsis" + (task.status === "Completed" ? " task-completed-title" : "")}>
                                                                {task.title}
                                                            </div>
                                                            <div
                                                                className="s"
                                                                style={isLate ? {
                                                                    color: "#d94b4b",
                                                                    fontWeight: 650
                                                                } : undefined}
                                                            >
                                                                {task.id} &middot; {isLate ? "was due " : "due "}
                                                                {formatShortDisplayDate(task.due)}
                                                            </div>
                                                        </div>
                                                        <div className="r">
                                                            <Badge dot
                                                                   className={TASK_STATUS_BADGE_CLASSES[task.status]}>
                                                                {task.status}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="muted" style={{fontSize: 12.6, padding: "8px 0"}}>
                                                No deadlines in the next 14 days
                                            </div>
                                        )}
                                    </div>

                                    {canAssignToUser ? (
                                        <button
                                            className="btn btn-ghost btn-sm"
                                            style={{marginTop: 10}}
                                            onClick={() => openTask(null, {assignees: [person.id]})}
                                        >
                                            <Icon name="plus"/> Assign task
                                        </button>
                                    ) : null}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <EmptyStateBox
                    iconName="team"
                    title="No workload to show"
                    subtitle="Ask the Super Admin if you should see your team's workload"
                />
            )}
        </>
    );
}

/* ==========================================================================
   3. KANBAN TASK BOARD VIEW
   ========================================================================== */

export function Board() {
    const [dueSort, setDueSort] = useState("");
    const [letterFilter, setLetterFilter] = useState([]);
    const [letterMode, setLetterMode] = useState("filter");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [filtersClosing, setFiltersClosing] = useState(false);
    const filtersPopoverRef = useRef(null);
    const filtersCloseTimerRef = useRef(null);

    const openFiltersSheet = () => {
        if (filtersCloseTimerRef.current) {
            clearTimeout(filtersCloseTimerRef.current);
            filtersCloseTimerRef.current = null;
        }
        setFiltersClosing(false);
        setFiltersOpen(true);
    };

    const closeFiltersSheet = () => {
        if (!filtersOpen || filtersClosing) return;
        setFiltersClosing(true);
        filtersCloseTimerRef.current = setTimeout(() => {
            setFiltersOpen(false);
            setFiltersClosing(false);
            filtersCloseTimerRef.current = null;
        }, 200);
    };

    useEffect(() => {
        return () => {
            if (filtersCloseTimerRef.current) clearTimeout(filtersCloseTimerRef.current);
        };
    }, []);

    useEffect(() => {
        if (!filtersOpen) return;
        const handleOutside = event => {
            if (filtersPopoverRef.current && !filtersPopoverRef.current.contains(event.target)) {
                closeFiltersSheet();
            }
        };
        const handleKey = event => {
            if (event.key === "Escape") closeFiltersSheet();
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleKey);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleKey);
        };
    }, [filtersOpen, filtersClosing]);
    const taskFilters = appStore.taskFilters;
    const [dragOverColumn, setDragOverColumn] = useState("");
    const [optimisticMovedTasks, setOptimisticMovedTasks] = useState({});
    const draggedTaskIdRef = useRef(null);

    const scopedTaskList = getTasksByCurrentScope();
    const filteredTasks = scopedTaskList.filter(
        task =>
            !(taskFilters.projectFilter && task.project !== taskFilters.projectFilter) &&
            !(taskFilters.assigneeFilter && !isTaskAssignedToUser(task, taskFilters.assigneeFilter))
    );

    const availableProjects = (appStore.database.projects || []).filter(project =>
        scopedTaskList.some(task => task.project === project.id)
    );

    const isTeamScope = taskFilters.scope === "team" && hasTeamView();
    const availablePeople = isTeamScope
        ? isCurrentUserAdmin() || appStore.currentUser.seesAllTasks
            ? getActiveUsers()
            : getTeamUsers()
        : [];

    const getEffectiveStatus = task => optimisticMovedTasks[task.id] || task.status;

    const handleCardDrop = async targetColumn => {
        setDragOverColumn("");
        const taskId = draggedTaskIdRef.current;
        draggedTaskIdRef.current = null;

        const task = getTaskById(taskId);
        if (!task || getEffectiveStatus(task) === targetColumn) return;

        if ((targetColumn === "Cancelled" || task.status === "Cancelled") && !isCurrentUserSuperAdmin()) {
            showToast("Only the Super Admin can cancel a task or reopen a cancelled task.", "err");
            return;
        }

        setOptimisticMovedTasks(previous => ({...previous, [taskId]: targetColumn}));

        try {
            await API.setStatus(taskId, targetColumn);
            showToast(`${taskId} moved to ${targetColumn}`);
            await safeRefresh();
        } catch (dropError) {
            showErrorToast(dropError);
        }

        setOptimisticMovedTasks(previous => {
            const next = {...previous};
            delete next[taskId];
            return next;
        });
    };

    return (
        <>
            <div className="page-head">
                <select
                    className="i sel"
                    id="fProj"
                    value={taskFilters.projectFilter}
                    onChange={event => updateTaskFilters({projectFilter: event.target.value})}
                >
                    <option value="">All projects</option>
                    {availableProjects.map(project => (
                        <option key={project.id} value={project.id}>
                            {project.name}
                        </option>
                    ))}
                </select>

                {availablePeople.length ? (
                    <select
                        className="i sel"
                        id="fAss"
                        value={String(taskFilters.assigneeFilter)}
                        onChange={event => updateTaskFilters({assigneeFilter: event.target.value})}
                    >
                        <option value="">Everyone</option>
                        {availablePeople.map(person => (
                            <option key={person.id} value={person.id}>
                                {person.name}
                            </option>
                        ))}
                    </select>
                ) : null}

                {taskFilters.projectFilter || taskFilters.assigneeFilter ? (
                    <button
                        className="btn btn-ghost btn-sm"
                        id="clrF"
                        onClick={() => {
                            setLetterFilter([]);
                            updateTaskFilters({projectFilter: "", assigneeFilter: ""});
                        }}
                    >
                        <Icon name="x"/> Clear
                    </button>
                ) : null}

                <DueDateSortControls value={dueSort} onChange={setDueSort}/>
                <LetterFilterPopover
                    items={filteredTasks}
                    getLabel={t => t.title || t.code || ""}
                    selectedLetters={letterFilter}
                    onChangeSelectedLetters={setLetterFilter}
                    mode={letterMode}
                    onChangeMode={setLetterMode}
                />

                <span className="info">
          {pluralize(filteredTasks.length, "task")}
                    {isTeamScope ? "" : " assigned to you or created by you"} &middot; drag a card to change its status
        </span>

                <span className="spacer"/>
                <ScopeSegmentedControl onChange={newScope => updateTaskFilters({scope: newScope, assigneeFilter: ""})}/>
            </div>

            <div className="kanban six" id="kanban">
                {BOARD_COLS.map(columnName => {
                    const cardsInColumn = applyDueDateSort(
                        filterByLetterSelection(filteredTasks, letterFilter, letterMode, t => t.title || t.code || "").filter(task => getEffectiveStatus(task) === columnName),
                        dueSort
                    );

                    return (
                        <div
                            key={columnName}
                            className={"kcol" + (dragOverColumn === columnName ? " over" : "")}
                            data-col={columnName}
                            onDragOver={event => {
                                if (draggedTaskIdRef.current) {
                                    event.preventDefault();
                                    if (dragOverColumn !== columnName) setDragOverColumn(columnName);
                                }
                            }}
                            onDragLeave={event => {
                                if (!event.currentTarget.contains(event.relatedTarget)) {
                                    setDragOverColumn("");
                                }
                            }}
                            onDrop={event => {
                                event.preventDefault();
                                handleCardDrop(columnName);
                            }}
                        >
                            <div className="kcol-head">
                                <i style={{background: STATUS_HEX_COLORS[columnName]}}/>
                                <strong>{columnName}</strong>
                                <span className="c">{cardsInColumn.length}</span>
                            </div>

                            {cardsInColumn.length ? (
                                cardsInColumn.map(task => (
                                    <KanbanCard key={task.id} task={task} dragRef={draggedTaskIdRef}/>
                                ))
                            ) : (
                                <div className="kdrop muted">Drop tasks here</div>
                            )}
                        </div>
                    );
                })}
            </div>
        </>
    );
}

const EMPTY_DRAG_IMG = typeof Image !== "undefined" ? new Image() : null;
if (EMPTY_DRAG_IMG) {
    EMPTY_DRAG_IMG.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
}

function KanbanDragLoaderSvg() {
    return (
        <svg width="110" height="82" viewBox="0 0 150 100" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="10X flipping task cards loader">
            <style>{`
                .v5-t1 { transform-origin: 42px 72px; animation: v5Lift calc(1.5s / var(--speed-mult, 1)) ease-in-out 0s infinite; }
                .v5-t2 { transform-origin: 75px 72px; animation: v5Lift calc(1.5s / var(--speed-mult, 1)) ease-in-out calc(0.2s / var(--speed-mult, 1)) infinite; }
                .v5-t3 { transform-origin: 108px 72px; animation: v5Lift calc(1.5s / var(--speed-mult, 1)) ease-in-out calc(0.4s / var(--speed-mult, 1)) infinite; }
                @keyframes v5Lift {
                    0%, 100% { transform: translateY(0) scale(1); opacity: 0.62; }
                    50% { transform: translateY(-6px) scale(1.07); opacity: 1; }
                }
            `}</style>
            <g transform="translate(34, 6)">
                <path d="M36 42 L50 26 L38 12 L45 12 L53 21 L61 12 L68 12 L56 26 L69 42 L60 42 L52 30 L43 42 Z" fill="#56c214" />
                <path d="M8 18 L15 15 L15 37 L9 37 L9 21 L6 22 Z" fill="#084c8d" />
                <circle cx="25" cy="26" r="9" stroke="#0b69c3" strokeWidth="2.4" />
                <rect x="22.5" y="23" width="3" height="3" fill="#0d8ae8" />
            </g>
            <g className="v5-t1">
                <rect x="30" y="58" width="24" height="28" rx="5" fill="#0b69c3" fillOpacity="0.14" stroke="#0b69c3" strokeWidth="2" />
                <line x1="35" y1="66" x2="49" y2="66" stroke="#084c8d" strokeWidth="2" strokeLinecap="round" />
                <line x1="35" y1="73" x2="45" y2="73" stroke="#0d8ae8" strokeWidth="2" strokeLinecap="round" />
            </g>
            <g className="v5-t2">
                <rect x="63" y="58" width="24" height="28" rx="5" fill="#56c214" fillOpacity="0.16" stroke="#56c214" strokeWidth="2" />
                <line x1="68" y1="66" x2="82" y2="66" stroke="#56c214" strokeWidth="2" strokeLinecap="round" />
                <line x1="68" y1="73" x2="78" y2="73" stroke="#56c214" strokeWidth="2" strokeLinecap="round" />
            </g>
            <g className="v5-t3">
                <rect x="96" y="58" width="24" height="28" rx="5" fill="#0b69c3" fillOpacity="0.14" stroke="#0b69c3" strokeWidth="2" />
                <line x1="101" y1="66" x2="115" y2="66" stroke="#084c8d" strokeWidth="2" strokeLinecap="round" />
                <line x1="101" y1="73" x2="111" y2="73" stroke="#0d8ae8" strokeWidth="2" strokeLinecap="round" />
            </g>
        </svg>
    );
}

function KanbanCard({task, t, dragRef, drag}) {
    const resolvedTask = task || t;
    const resolvedDragRef = dragRef || drag;

    const [isDragging, setIsDragging] = useState(false);
    const [dragPos, setDragPos] = useState(null);
    const [dragCardSize, setDragCardSize] = useState(null);

    useEffect(() => {
        if (!isDragging) {
            setDragPos(null);
            setDragCardSize(null);
            return;
        }
        const handleDragOver = e => {
            if (e.clientX || e.clientY) {
                setDragPos({x: e.clientX, y: e.clientY});
            }
        };
        window.addEventListener("dragover", handleDragOver, true);
        return () => window.removeEventListener("dragover", handleDragOver, true);
    }, [isDragging]);
    const subtasks = resolvedTask.subtasks || [];
    const completedSubtasks = subtasks.filter(sub => Number(sub.done)).length;
    const isOverdue = isTaskOverdue(resolvedTask);
    const canUpdate = can.updateTask(resolvedTask) && canChangeTaskStatus(resolvedTask);

    return (
        <div
            className={"kcard" + (isDragging ? " dragging" : "")}
            data-task={resolvedTask.id}
            data-id={resolvedTask.id}
            draggable={Boolean(canUpdate)}
            style={canUpdate ? {position: "relative"} : {position: "relative", cursor: "pointer"}}
            onClick={() => navigateToDetail("task", resolvedTask.id)}
            onDragStart={event => {
                resolvedDragRef.current = resolvedTask.id;
                const rect = event.currentTarget.getBoundingClientRect();
                setDragCardSize({width: rect.width, height: rect.height});
                setIsDragging(true);
                if (event.clientX || event.clientY) {
                    setDragPos({x: event.clientX, y: event.clientY});
                }
                try {
                    event.dataTransfer.setData("text/plain", resolvedTask.id);
                    event.dataTransfer.effectAllowed = "move";
                    if (EMPTY_DRAG_IMG && event.dataTransfer.setDragImage) {
                        event.dataTransfer.setDragImage(EMPTY_DRAG_IMG, 0, 0);
                    }
                } catch (dataTransferError) {
                    // Handled gracefully in legacy browsers
                }
            }}
            onDragEnd={() => setIsDragging(false)}
        >
            {isDragging && (
                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 5,
                        pointerEvents: "none",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "rgba(255, 255, 255, 0.32)",
                        backdropFilter: "blur(18px) saturate(180%)",
                        WebkitBackdropFilter: "blur(18px) saturate(180%)",
                        border: "1px solid rgba(255, 255, 255, 0.72)",
                        boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.8)",
                        borderRadius: "inherit"
                    }}
                >
                    <KanbanDragLoaderSvg />
                </div>
            )}
            {isDragging && dragPos && dragCardSize && createPortal(
                <div
                    aria-hidden="true"
                    style={{
                        position: "fixed",
                        left: dragPos.x,
                        top: dragPos.y,
                        width: dragCardSize.width,
                        height: dragCardSize.height,
                        transform: "translate(-50%, -50%)",
                        zIndex: 9999,
                        pointerEvents: "none",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "rgba(255, 255, 255, 0.32)",
                        backdropFilter: "blur(18px) saturate(180%)",
                        WebkitBackdropFilter: "blur(18px) saturate(180%)",
                        border: "1px solid rgba(255, 255, 255, 0.72)",
                        borderRadius: 12,
                        boxShadow: "0 16px 36px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.8)"
                    }}
                >
                    <KanbanDragLoaderSvg />
                </div>,
                document.body
            )}
            <div style={{display: "flex", alignItems: "center", gap: 6}}>
                <span className="kcard-id">{resolvedTask.id}</span>
                <span
                    className={"badge " + (PRIORITY_BADGE_CLASSES[resolvedTask.priority] || "b-grey")}
                    style={{marginLeft: "auto", fontSize: 10.3, padding: "1px 7px"}}
                >
          {resolvedTask.priority}
        </span>
            </div>

            <div className={"kcard-title" + (resolvedTask.status === "Completed" ? " task-completed-title" : "")}>
                {resolvedTask.title}
            </div>

            {resolvedTask.project ? (
                <div className="muted ellipsis" style={{fontSize: 11}}>
                    {getProjectNameById(resolvedTask.project)}
                </div>
            ) : null}

            {subtasks.length ? (
                <div className="bar" style={{height: 5, marginTop: 8}}>
                    <i style={{width: `${Math.round((completedSubtasks / subtasks.length) * 100)}%`}}/>
                </div>
            ) : null}

            <div className="kcard-meta">
                <AssigneeAvatarStack task={resolvedTask} max={3}/>
                <span className={"kcard-due" + (isOverdue ? " late" : "")}>
          <Icon name="clock"/>
                    {formatShortDisplayDate(resolvedTask.due)}
        </span>
            </div>
        </div>
    );
}

/* ==========================================================================
   4. CALENDAR SCHEDULING VIEW
   ========================================================================== */

export function Calendar() {
    const activeCalendarState = appStore.calendarDate;
    const currentMonthDate = new Date(
        activeCalendarState.getFullYear(),
        activeCalendarState.getMonth(),
        1
    );
    const activeMonthIndex = currentMonthDate.getMonth();

    const calendarGridStartDate = new Date(currentMonthDate);
    calendarGridStartDate.setDate(1 - ((currentMonthDate.getDay() + 6) % 7));

    const todayDateString = getTodayISO();
    const tasksByDueDateMap = {};

    getTasksByCurrentScope().forEach(task => {
        if (task.due) {
            const dateKey = String(task.due).slice(0, 10);
            tasksByDueDateMap[dateKey] = tasksByDueDateMap[dateKey] || [];
            tasksByDueDateMap[dateKey].push(task);
        }
    });

    const calendarDayCells = [];
    for (let dayOffset = 0; dayOffset < 42; dayOffset++) {
        const cellDate = new Date(
            calendarGridStartDate.getFullYear(),
            calendarGridStartDate.getMonth(),
            calendarGridStartDate.getDate() + dayOffset
        );

        if (dayOffset >= 35 && cellDate.getMonth() !== activeMonthIndex) {
            break;
        }

        const isoDateKey = formatDateToISO(cellDate);
        const dayEvents = sortTasks(tasksByDueDateMap[isoDateKey] || []);
        const isCurrentMonth = cellDate.getMonth() === activeMonthIndex;
        const isToday = isoDateKey === todayDateString;

        calendarDayCells.push(
            <div
                key={isoDateKey}
                className={
                    "cal-cell" +
                    (!isCurrentMonth ? " out" : "") +
                    (isToday ? " today" : "")
                }
            >
                <div className="cal-d">
                    <span>{cellDate.getDate()}</span>
                    {dayEvents.length ? (
                        <span className="muted" style={{fontSize: 10}}>
              {dayEvents.length}
            </span>
                    ) : null}
                </div>

                {dayEvents.slice(0, 3).map(task => {
                    const statusClass =
                        task.status === "Completed"
                            ? "done"
                            : isTaskOverdue(task)
                                ? "late"
                                : task.priority === "High" || task.priority === "Urgent"
                                    ? "hi"
                                    : "";

                    return (
                        <div
                            key={task.id}
                            className={"cal-ev " + statusClass + (task.status === "Completed" ? " task-completed-title" : "")}
                            data-task={task.id}
                            title={`${task.id} - ${task.title} (${task.status})`}
                            onClick={() => navigateToDetail("task", task.id)}
                        >
                            {task.title}
                        </div>
                    );
                })}

                {dayEvents.length > 3 ? (
                    <div
                        className="muted"
                        style={{fontSize: 10.5, marginTop: 3}}
                        title={dayEvents.slice(3).map(t => t.title).join(", ")}
                    >
                        +{dayEvents.length - 3} more
                    </div>
                ) : null}
            </div>
        );
    }

    const navigateMonth = monthOffset => {
        appStore.calendarDate =
            monthOffset === 0
                ? new Date()
                : new Date(
                    activeCalendarState.getFullYear(),
                    activeCalendarState.getMonth() + monthOffset,
                    1
                );
        emitStoreChange();
    };

    const isTeamScope = appStore.taskFilters.scope === "team" && hasTeamView();

    return (
        <div className="card">
            <div className="card-head">
                <div>
                    <h3>
                        {currentMonthDate.toLocaleDateString("en-IN", {
                            month: "long",
                            year: "numeric"
                        })}
                    </h3>
                    <div className="sub">
                        {isTeamScope ? "Your team's tasks" : "Tasks assigned to you or created by you"} by due date
                    </div>
                </div>

                <div className="right">
                    <ScopeSegmentedControl
                        onChange={newScope => updateTaskFilters({scope: newScope, assigneeFilter: ""})}
                    />
                    <button
                        className="icon-sq"
                        id="calPrev"
                        title="Previous month"
                        onClick={() => navigateMonth(-1)}
                    >
                        <Icon name="chevL"/>
                    </button>
                    <button
                        className="btn btn-ghost btn-sm"
                        id="calToday"
                        onClick={() => navigateMonth(0)}
                    >
                        Today
                    </button>
                    <button
                        className="icon-sq"
                        id="calNext"
                        title="Next month"
                        onClick={() => navigateMonth(1)}
                    >
                        <Icon name="chev"/>
                    </button>
                </div>
            </div>

            <div className="card-body">
                <div className="cal-scroll">
                    <div className="cal-inner">
                        <div className="cal-head">
                            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(dayName => (
                                <div key={dayName}>{dayName}</div>
                            ))}
                        </div>
                        <div className="cal-grid">{calendarDayCells}</div>
                    </div>
                </div>

                <div className="cal-legend">
          <span>
            <i style={{background: "var(--navy)"}}/>
            Open
          </span>
                    <span>
            <i style={{background: "var(--amber)"}}/>
            High priority
          </span>
                    <span>
            <i style={{background: "var(--red)"}}/>
            Overdue
          </span>
                    <span>
            <i style={{background: "var(--green)"}}/>
            Completed
          </span>
                </div>
            </div>
        </div>
    );
}

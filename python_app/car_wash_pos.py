# -*- coding: utf-8 -*-
"""
نظام إدارة مغسلة السيارات ونقطة البيع والمخزون (Car Wash & Mini POS System)
تطبيق سطح مكتب متكامل بلغة Python + Tkinter + SQLite3 + OOP
يدعم اللغة العربية بواجهة عصرية متناسقة الألوان.
"""

from __future__ import annotations

import os
import sqlite3
from datetime import datetime
import tkinter as tk
from tkinter import ttk, messagebox


# ==============================================================================
# 1. إعدادات الألوان والخطوط والثوابت (Theme & Constants)
# ==============================================================================

COLORS = {
    "navy": "#0F172A",          # كحلي داكن للقائمة الجانبية
    "navy_hover": "#1E293B",    # كحلي أفتح عند التمرير
    "sky": "#0284C7",           # أزرق سماوي للأزرار والعناصر النشطة
    "sky_light": "#E0F2FE",     # أزرق سماوي فاتح للتمييز
    "sky_accent": "#38BDF8",    # سماوي مشرق
    "bg": "#F8FAFC",            # خلفية رئيسية فاتحة
    "card": "#FFFFFF",          # خلفية البطاقات (أبيض ناصع)
    "border": "#CBD5E1",        # حدود ناعمة
    "text": "#0F172A",          # نص أساسي داكن
    "muted": "#475569",         # نص ثانوي
    "danger_bg": "#FEE2E2",     # خلفية تنبيه نفاد المخزون
    "danger_fg": "#B91C1C",     # نص تنبيه نفاد المخزون
    "success": "#15803D",       # أخضر للنجاح
    "warning": "#B45309",       # برتقالي للتحذير
}

FONT_FAMILY = "Calibri"
FONTS = {
    "title": (FONT_FAMILY, 20, "bold"),
    "subtitle": (FONT_FAMILY, 13, "bold"),
    "body": (FONT_FAMILY, 12),
    "body_bold": (FONT_FAMILY, 12, "bold"),
    "small": (FONT_FAMILY, 10),
    "kpi": (FONT_FAMILY, 18, "bold"),
    "mono": ("Consolas", 11),
}

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pos_inventory.db")
WASH_LOG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "wash_orders.txt")
LOW_STOCK_THRESHOLD = 5

CAR_SIZES = {
    "سيدان": {"price": 50, "time": 20},
    "دفع رباعي": {"price": 80, "time": 30},
    "نقل": {"price": 120, "time": 45},
}

EXTRA_SERVICES = {
    "غسيل خارجي": {"price": 30, "time": 15},
    "تنظيف داخلي": {"price": 40, "time": 20},
    "تلميع": {"price": 60, "time": 25},
}


# ==============================================================================
# 2. البرمجة كائنية التوجه لنظام مغسلة السيارات (Car Wash OOP)
# ==============================================================================

class Customer:
    """الكلاس الأساسي لبيانات العميل."""

    def __init__(self, name: str, phone: str) -> None:
        self.name = name.strip()
        self.phone = phone.strip()


class CarWashOrder(Customer):
    """الكلاس الفرعي لطلب غسيل السيارة ويرث من Customer."""

    def __init__(
        self,
        name: str,
        phone: str,
        plate_number: str,
        car_size: str,
        extra_services: list[str] | None = None,
    ) -> None:
        super().__init__(name, phone)
        self.plate_number = plate_number.strip()
        self.car_size = car_size
        self.extra_services = list(extra_services or [])
        self.created_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        self.total_cost, self.estimated_minutes = self.calculate()

    def calculate(self) -> tuple[int, int]:
        """حساب التكلفة الإجمالية والوقت المتوقع بالدقائق."""
        if self.car_size not in CAR_SIZES:
            raise ValueError("يرجى اختيار حجم سيارة صحيح.")

        cost = CAR_SIZES[self.car_size]["price"]
        minutes = CAR_SIZES[self.car_size]["time"]

        for service in self.extra_services:
            if service in EXTRA_SERVICES:
                cost += EXTRA_SERVICES[service]["price"]
                minutes += EXTRA_SERVICES[service]["time"]

        return cost, minutes

    def validate(self) -> None:
        """التحقق من اكتمال الحقول المطلوبة."""
        if not self.name:
            raise ValueError("يرجى إدخال اسم العميل.")
        if not self.phone:
            raise ValueError("يرجى إدخال رقم الهاتف.")
        if not self.plate_number:
            raise ValueError("يرجى إدخال رقم اللوحة.")

    def format_invoice(self) -> str:
        """تنسيق نص الفاتورة للحفظ والعرض."""
        services_text = "، ".join(self.extra_services) if self.extra_services else "بدون خدمات إضافية"
        lines = [
            "==========================================",
            "         فاتورة مغسلة السيارات           ",
            "==========================================",
            f"التاريخ والوقت : {self.created_at}",
            f"اسم العميل     : {self.name}",
            f"رقم الهاتف     : {self.phone}",
            f"رقم اللوحة     : {self.plate_number}",
            f"حجم السيارة    : {self.car_size}",
            f"الخدمات الإضافية: {services_text}",
            "------------------------------------------",
            f"التكلفة الإجمالية : {self.total_cost} ج.م",
            f"الوقت المتوقع     : {self.estimated_minutes} دقيقة",
            "==========================================",
        ]
        return "\n".join(lines)

    def format_summary_line(self) -> str:
        """سطر ملخص للعرض داخل Listbox."""
        services_count = len(self.extra_services)
        return (
            f"{self.created_at[11:16]} | {self.name} ({self.plate_number}) "
            f"- {self.car_size} - خدمات: {services_count} | {self.total_cost} ج.م ({self.estimated_minutes} د)"
        )


# ==============================================================================
# 3. طبقة قاعدة البيانات SQLite3 لنظام المبيعات والمخزون (Database Manager)
# ==============================================================================

class DatabaseManager:
    """إدارة قاعدة البيانات pos_inventory.db والجداول والعلاقات."""

    def __init__(self, db_path: str = DB_PATH) -> None:
        self.db_path = db_path
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS products (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    price REAL NOT NULL CHECK(price >= 0),
                    quantity INTEGER NOT NULL CHECK(quantity >= 0)
                );
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS invoices (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    created_at TEXT NOT NULL,
                    total REAL NOT NULL CHECK(total >= 0)
                );
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS invoice_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    invoice_id INTEGER NOT NULL,
                    product_id INTEGER NOT NULL,
                    quantity INTEGER NOT NULL CHECK(quantity > 0),
                    subtotal REAL NOT NULL CHECK(subtotal >= 0),
                    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
                    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
                );
                """
            )

            count = conn.execute("SELECT COUNT(*) FROM products;").fetchone()[0]
            if count == 0:
                seed_products = [
                    ("شامبو غسيل سيارات مركز 1 لتر", 95.0, 14),
                    ("ملمع تابلوه وفينيل", 75.0, 8),
                    ("فوطة مايكروفايبر أصلية", 45.0, 3),
                    ("معطر سيارات فانيليا", 35.0, 4),
                    ("ملمع إطارات وجنوط", 110.0, 10),
                    ("مياه معدنية باردة", 10.0, 24),
                ]
                conn.executemany(
                    "INSERT INTO products (name, price, quantity) VALUES (?, ?, ?);",
                    seed_products,
                )

    def get_all_products(self) -> list[dict]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT id, name, price, quantity FROM products ORDER BY id DESC;"
            ).fetchall()
            return [dict(row) for row in rows]

    def get_low_stock_products(self, threshold: int = LOW_STOCK_THRESHOLD) -> list[dict]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT id, name, price, quantity FROM products WHERE quantity < ? ORDER BY quantity ASC;",
                (threshold,),
            ).fetchall()
            return [dict(row) for row in rows]

    def add_product(self, name: str, price: float, quantity: int) -> int:
        clean_name = name.strip()
        if not clean_name:
            raise ValueError("يرجى إدخال اسم المنتج.")
        if price <= 0:
            raise ValueError("يجب أن يكون السعر أكبر من صفر.")
        if quantity < 0:
            raise ValueError("لا يمكن أن تكون الكمية سالبة.")

        with self._connect() as conn:
            try:
                cursor = conn.execute(
                    "INSERT INTO products (name, price, quantity) VALUES (?, ?, ?);",
                    (clean_name, float(price), int(quantity)),
                )
                return int(cursor.lastrowid)
            except sqlite3.IntegrityError as exc:
                raise ValueError("يوجد منتج مسجل بنفس الاسم بالفعل.") from exc

    def update_product(self, product_id: int, name: str, price: float, quantity: int) -> None:
        clean_name = name.strip()
        if not clean_name:
            raise ValueError("يرجى إدخال اسم المنتج.")
        if price <= 0:
            raise ValueError("يجب أن يكون السعر أكبر من صفر.")
        if quantity < 0:
            raise ValueError("لا يمكن أن تكون الكمية سالبة.")

        with self._connect() as conn:
            try:
                cursor = conn.execute(
                    "UPDATE products SET name = ?, price = ?, quantity = ? WHERE id = ?;",
                    (clean_name, float(price), int(quantity), int(product_id)),
                )
                if cursor.rowcount == 0:
                    raise ValueError("المنتج المحدد غير موجود.")
            except sqlite3.IntegrityError as exc:
                raise ValueError("يوجد منتج آخر بنفس الاسم.") from exc

    def delete_product(self, product_id: int) -> None:
        with self._connect() as conn:
            try:
                cursor = conn.execute(
                    "DELETE FROM products WHERE id = ?;",
                    (int(product_id),),
                )
                if cursor.rowcount == 0:
                    raise ValueError("المنتج غير موجود.")
            except sqlite3.IntegrityError as exc:
                raise ValueError("لا يمكن حذف هذا المنتج لارتباطه بفواتير مبيعات سابقة.") from exc

    def create_sale_invoice(self, cart_items: list[dict]) -> tuple[int, str, float]:
        """
        تنفيذ عملية البيع داخل معاملة قاعدة بيانات واحدة:
        - التحقق من توفر الكمية لكل منتج
        - خصم الكمية من جدول products
        - إنشاء سجل في جدول invoices وسجلات التفاصيل في invoice_items
        """
        if not cart_items:
            raise ValueError("سلة المبيعات فارغة.")

        created_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        total = 0.0

        with self._connect() as conn:
            verified_items: list[dict] = []
            for item in cart_items:
                pid = int(item["product_id"])
                req_qty = int(item["quantity"])
                if req_qty <= 0:
                    raise ValueError("الكمية المطلوبة يجب أن تكون أكبر من صفر.")

                row = conn.execute(
                    "SELECT id, name, price, quantity FROM products WHERE id = ?;",
                    (pid,),
                ).fetchone()
                if row is None:
                    raise ValueError(f"المنتج رقم {pid} غير موجود في المخزون.")
                if req_qty > int(row["quantity"]):
                    raise ValueError(
                        f"الكمية المطلوبة من '{row['name']}' ({req_qty}) أكبر من المتاح بالمخزون ({row['quantity']})."
                    )

                subtotal = round(float(row["price"]) * req_qty, 2)
                total = round(total + subtotal, 2)
                verified_items.append(
                    {
                        "product_id": pid,
                        "name": row["name"],
                        "price": float(row["price"]),
                        "quantity": req_qty,
                        "subtotal": subtotal,
                    }
                )

            inv_cursor = conn.execute(
                "INSERT INTO invoices (created_at, total) VALUES (?, ?);",
                (created_at, total),
            )
            invoice_id = int(inv_cursor.lastrowid)

            for v_item in verified_items:
                conn.execute(
                    """
                    INSERT INTO invoice_items (invoice_id, product_id, quantity, subtotal)
                    VALUES (?, ?, ?, ?);
                    """,
                    (invoice_id, v_item["product_id"], v_item["quantity"], v_item["subtotal"]),
                )
                conn.execute(
                    "UPDATE products SET quantity = quantity - ? WHERE id = ?;",
                    (v_item["quantity"], v_item["product_id"]),
                )

        return invoice_id, created_at, total

    @staticmethod
    def format_pos_invoice(
        invoice_id: int,
        created_at: str,
        items: list[dict],
        total: float,
    ) -> str:
        lines = [
            "==========================================",
            f"           فاتورة مبيعات رقم #{invoice_id}",
            "==========================================",
            f"التاريخ والوقت: {created_at}",
            "------------------------------------------",
            f"{'المنتج':<20} {'الكمية':>5} {'الإجمالي':>10}",
            "------------------------------------------",
        ]
        for item in items:
            name_short = str(item["name"])[:18]
            lines.append(
                f"{name_short:<20} {item['quantity']:>5} {item['subtotal']:>8.2f} ج"
            )
        lines.extend(
            [
                "------------------------------------------",
                f"الإجمالي الكلي : {total:.2f} ج.م",
                "==========================================",
                "        شكراً لزيارتكم - أهلاً بكم        ",
            ]
        )
        return "\n".join(lines)


# ==============================================================================
# 4. التطبيق الرئيسي بواجهة Tkinter الحديثة (Dashboard Application)
# ==============================================================================

class CarWashPOSApp(tk.Tk):
    """النافذة الرئيسية بنظام Dashboard وقائمة تنقل جانبية."""

    def __init__(self, db_manager: DatabaseManager | None = None) -> None:
        super().__init__()
        self.db = db_manager or DatabaseManager()
        self.title("نظام إدارة مغسلة السيارات والمبيعات والمخزون")
        self.geometry("1240x760")
        self.minsize(1060, 680)
        self.configure(bg=COLORS["bg"])

        self.wash_orders: list[CarWashOrder] = []
        self.cart: dict[int, dict] = {}
        self.selected_product_id: int | None = None
        self.nav_buttons: dict[str, tk.Button] = {}
        self.pages: dict[str, tk.Frame] = {}

        self._configure_ttk_styles()
        self._build_layout()
        self.show_page("car_wash")

    def _configure_ttk_styles(self) -> None:
        style = ttk.Style(self)
        style.theme_use("clam")
        style.configure(
            "Custom.Treeview",
            background=COLORS["card"],
            foreground=COLORS["text"],
            fieldbackground=COLORS["card"],
            rowheight=34,
            font=FONTS["body"],
            borderwidth=0,
        )
        style.configure(
            "Custom.Treeview.Heading",
            background=COLORS["navy"],
            foreground="#FFFFFF",
            font=FONTS["body_bold"],
            padding=(8, 6),
        )
        style.map(
            "Custom.Treeview",
            background=[("selected", COLORS["sky_light"])],
            foreground=[("selected", COLORS["navy"])],
        )

    def _build_layout(self) -> None:
        # تخطيط يميني للغة العربية: الشريط الجانبي على اليمين والمحتوى على اليسار
        self.sidebar = tk.Frame(self, bg=COLORS["navy"], width=250)
        self.sidebar.pack(side="right", fill="y")
        self.sidebar.pack_propagate(False)

        self.main_area = tk.Frame(self, bg=COLORS["bg"])
        self.main_area.pack(side="left", fill="both", expand=True)

        # رأس الشريط الجانبي
        brand_frame = tk.Frame(self.sidebar, bg=COLORS["navy"], pady=24, padx=16)
        brand_frame.pack(fill="x")
        tk.Label(
            brand_frame,
            text="بوابة المغسلة والمبيعات",
            bg=COLORS["navy"],
            fg="#FFFFFF",
            font=(FONT_FAMILY, 16, "bold"),
            anchor="e",
        ).pack(fill="x")
        tk.Label(
            brand_frame,
            text="Car Wash & Mini POS",
            bg=COLORS["navy"],
            fg=COLORS["sky_accent"],
            font=(FONT_FAMILY, 11),
            anchor="e",
        ).pack(fill="x", pady=(4, 0))

        tk.Frame(self.sidebar, bg="#1E293B", height=1).pack(fill="x", padx=16, pady=(0, 14))

        nav_items = [
            ("car_wash", "نظام مغسلة السيارات"),
            ("inventory", "إدارة المنتجات والمخزون"),
            ("pos", "الكاشير ونقطة البيع"),
            ("team", "فريق العمل (Team)"),
        ]
        for key, label in nav_items:
            btn = tk.Button(
                self.sidebar,
                text=label,
                font=FONTS["body_bold"],
                bg=COLORS["navy"],
                fg="#E2E8F0",
                activebackground=COLORS["sky"],
                activeforeground="#FFFFFF",
                bd=0,
                relief="flat",
                anchor="e",
                padx=20,
                pady=12,
                cursor="hand2",
                command=lambda k=key: self.show_page(k),
            )
            btn.pack(fill="x", padx=12, pady=4)
            self.nav_buttons[key] = btn

        # شريط علوي للمحتوى
        self.header_bar = tk.Frame(self.main_area, bg=COLORS["card"], height=64, padx=24)
        self.header_bar.pack(fill="x")
        self.header_bar.pack_propagate(False)
        tk.Frame(self.main_area, bg=COLORS["border"], height=1).pack(fill="x")

        self.page_title_var = tk.StringVar(value="نظام مغسلة السيارات")
        tk.Label(
            self.header_bar,
            textvariable=self.page_title_var,
            bg=COLORS["card"],
            fg=COLORS["navy"],
            font=FONTS["title"],
            anchor="e",
        ).pack(side="right", pady=12)

        self.content_container = tk.Frame(self.main_area, bg=COLORS["bg"], padx=24, pady=20)
        self.content_container.pack(fill="both", expand=True)

        # بناء الصفحات الأربع
        self.pages["car_wash"] = self._build_car_wash_page(self.content_container)
        self.pages["inventory"] = self._build_inventory_page(self.content_container)
        self.pages["pos"] = self._build_pos_page(self.content_container)
        self.pages["team"] = self._build_team_page(self.content_container)

    def show_page(self, page_key: str) -> None:
        titles = {
            "car_wash": "نظام مغسلة السيارات التفاعلي",
            "inventory": "إدارة المنتجات والمخزون",
            "pos": "الكاشير ونقطة البيع (Mini POS)",
            "team": "فريق العمل - Team Members",
        }
        self.page_title_var.set(titles.get(page_key, ""))

        for key, frame in self.pages.items():
            frame.pack_forget()
        self.pages[page_key].pack(fill="both", expand=True)

        for key, btn in self.nav_buttons.items():
            if key == page_key:
                btn.configure(bg=COLORS["sky"], fg="#FFFFFF")
            else:
                btn.configure(bg=COLORS["navy"], fg="#E2E8F0")

        if page_key == "inventory":
            self.refresh_inventory_table()
        elif page_key == "pos":
            self.refresh_pos_products()

    # --------------------------------------------------------------------------
    # الصفحة 1: نظام مغسلة السيارات التفاعلي
    # --------------------------------------------------------------------------

    def _build_car_wash_page(self, parent: tk.Frame) -> tk.Frame:
        page = tk.Frame(parent, bg=COLORS["bg"])
        page.columnconfigure(0, weight=5)
        page.columnconfigure(1, weight=7)
        page.rowconfigure(0, weight=1)

        # بطاقة السجل (يسار)
        history_card = tk.Frame(
            page, bg=COLORS["card"], highlightbackground=COLORS["border"], highlightthickness=1, padx=18, pady=18
        )
        history_card.grid(row=0, column=0, sticky="nsew", padx=(0, 14))

        tk.Label(
            history_card,
            text="سجل طلبات الغسيل اليومية",
            bg=COLORS["card"],
            fg=COLORS["navy"],
            font=FONTS["subtitle"],
            anchor="e",
        ).pack(fill="x", pady=(0, 10))

        list_frame = tk.Frame(history_card, bg=COLORS["card"])
        list_frame.pack(fill="both", expand=True)

        scrollbar = tk.Scrollbar(list_frame, orient="vertical")
        self.wash_listbox = tk.Listbox(
            list_frame,
            font=FONTS["body"],
            bg="#F8FAFC",
            fg=COLORS["text"],
            selectbackground=COLORS["sky_light"],
            selectforeground=COLORS["navy"],
            justify="right",
            yscrollcommand=scrollbar.set,
            bd=1,
            relief="solid",
        )
        scrollbar.config(command=self.wash_listbox.yview)
        scrollbar.pack(side="left", fill="y")
        self.wash_listbox.pack(side="right", fill="both", expand=True)

        # بطاقة إدخال الطلب (يمين)
        form_card = tk.Frame(
            page, bg=COLORS["card"], highlightbackground=COLORS["border"], highlightthickness=1, padx=22, pady=18
        )
        form_card.grid(row=0, column=1, sticky="nsew")

        tk.Label(
            form_card,
            text="تسجيل طلب غسيل سيارة جديد",
            bg=COLORS["card"],
            fg=COLORS["navy"],
            font=FONTS["subtitle"],
            anchor="e",
        ).pack(fill="x", pady=(0, 14))

        fields_frame = tk.Frame(form_card, bg=COLORS["card"])
        fields_frame.pack(fill="x")
        fields_frame.columnconfigure(0, weight=1)
        fields_frame.columnconfigure(1, weight=0)

        self.wash_name_var = tk.StringVar()
        self.wash_phone_var = tk.StringVar()
        self.wash_plate_var = tk.StringVar()

        input_specs = [
            ("اسم العميل:", self.wash_name_var),
            ("رقم الهاتف:", self.wash_phone_var),
            ("رقم اللوحة:", self.wash_plate_var),
        ]
        for idx, (label_text, var) in enumerate(input_specs):
            entry = tk.Entry(
                fields_frame,
                textvariable=var,
                font=FONTS["body"],
                justify="right",
                bg="#F8FAFC",
                relief="solid",
                bd=1,
            )
            entry.grid(row=idx, column=0, sticky="ew", pady=6, padx=(0, 12), ipady=5)
            tk.Label(
                fields_frame,
                text=label_text,
                bg=COLORS["card"],
                fg=COLORS["text"],
                font=FONTS["body_bold"],
                anchor="e",
            ).grid(row=idx, column=1, sticky="e", pady=6)

        # حجم السيارة (Radiobutton)
        tk.Label(
            form_card,
            text="حجم السيارة:",
            bg=COLORS["card"],
            fg=COLORS["navy"],
            font=FONTS["body_bold"],
            anchor="e",
        ).pack(fill="x", pady=(14, 6))

        self.car_size_var = tk.StringVar(value="سيدان")
        size_frame = tk.Frame(form_card, bg=COLORS["card"])
        size_frame.pack(fill="x")
        for size_name, info in CAR_SIZES.items():
            rb = tk.Radiobutton(
                size_frame,
                text=f"{size_name} ({info['price']} ج / {info['time']} د)",
                value=size_name,
                variable=self.car_size_var,
                font=FONTS["body"],
                bg=COLORS["card"],
                fg=COLORS["text"],
                activebackground=COLORS["card"],
                selectcolor=COLORS["sky_light"],
                command=self._update_wash_estimate,
            )
            rb.pack(side="right", padx=(14, 0))

        # الخدمات الإضافية (Checkbutton)
        tk.Label(
            form_card,
            text="الخدمات الإضافية:",
            bg=COLORS["card"],
            fg=COLORS["navy"],
            font=FONTS["body_bold"],
            anchor="e",
        ).pack(fill="x", pady=(14, 6))

        self.extra_vars: dict[str, tk.BooleanVar] = {}
        extras_frame = tk.Frame(form_card, bg=COLORS["card"])
        extras_frame.pack(fill="x")
        for srv_name, info in EXTRA_SERVICES.items():
            var = tk.BooleanVar(value=False)
            self.extra_vars[srv_name] = var
            cb = tk.Checkbutton(
                extras_frame,
                text=f"{srv_name} (+{info['price']} ج / +{info['time']} د)",
                variable=var,
                font=FONTS["body"],
                bg=COLORS["card"],
                fg=COLORS["text"],
                activebackground=COLORS["card"],
                selectcolor=COLORS["sky_light"],
                command=self._update_wash_estimate,
            )
            cb.pack(side="right", padx=(12, 0))

        # لوحة الحساب الفوري
        estimate_box = tk.Frame(
            form_card, bg=COLORS["sky_light"], highlightbackground=COLORS["sky"], highlightthickness=1, padx=16, pady=12
        )
        estimate_box.pack(fill="x", pady=(18, 14))

        self.wash_estimate_label = tk.Label(
            estimate_box,
            text="",
            bg=COLORS["sky_light"],
            fg=COLORS["navy"],
            font=(FONT_FAMILY, 15, "bold"),
            anchor="center",
        )
        self.wash_estimate_label.pack(fill="x")
        self._update_wash_estimate()

        # زر تأكيد الطلب
        tk.Button(
            form_card,
            text="تأكيد الطلب وإصدار الفاتورة",
            font=FONTS["body_bold"],
            bg=COLORS["sky"],
            fg="#FFFFFF",
            activebackground=COLORS["navy"],
            activeforeground="#FFFFFF",
            bd=0,
            pady=10,
            cursor="hand2",
            command=self._submit_wash_order,
        ).pack(fill="x", pady=(4, 0))

        return page

    def _get_selected_extras(self) -> list[str]:
        return [name for name, var in self.extra_vars.items() if var.get()]

    def _update_wash_estimate(self) -> None:
        preview_order = CarWashOrder(
            name="preview",
            phone="000",
            plate_number="000",
            car_size=self.car_size_var.get(),
            extra_services=self._get_selected_extras(),
        )
        cost, minutes = preview_order.calculate()
        self.wash_estimate_label.configure(
            text=f"التكلفة المتوقعة: {cost} ج.م   |   الوقت المتوقع: {minutes} دقيقة"
        )

    def _submit_wash_order(self) -> None:
        try:
            order = CarWashOrder(
                name=self.wash_name_var.get(),
                phone=self.wash_phone_var.get(),
                plate_number=self.wash_plate_var.get(),
                car_size=self.car_size_var.get(),
                extra_services=self._get_selected_extras(),
            )
            order.validate()
        except ValueError as err:
            messagebox.showerror("خطأ في البيانات", str(err))
            return

        self.wash_orders.insert(0, order)
        self.wash_listbox.insert(0, order.format_summary_line())

        invoice_text = order.format_invoice()
        with open(WASH_LOG_PATH, "a", encoding="utf-8") as f:
            f.write(invoice_text + "\n\n")

        self._show_invoice_popup("فاتورة غسيل سيارة", invoice_text)

        self.wash_name_var.set("")
        self.wash_phone_var.set("")
        self.wash_plate_var.set("")
        for var in self.extra_vars.values():
            var.set(False)
        self.car_size_var.set("سيدان")
        self._update_wash_estimate()

    def _show_invoice_popup(self, title: str, content: str) -> None:
        popup = tk.Toplevel(self)
        popup.title(title)
        popup.geometry("460x440")
        popup.configure(bg=COLORS["card"])
        popup.transient(self)
        popup.grab_set()

        tk.Label(
            popup,
            text=title,
            bg=COLORS["navy"],
            fg="#FFFFFF",
            font=FONTS["subtitle"],
            pady=10,
        ).pack(fill="x")

        text_box = tk.Text(
            popup,
            font=FONTS["mono"],
            bg="#F8FAFC",
            fg=COLORS["text"],
            padx=14,
            pady=14,
            bd=1,
            relief="solid",
        )
        text_box.insert("1.0", content)
        text_box.configure(state="disabled")
        text_box.pack(fill="both", expand=True, padx=16, pady=14)

        tk.Button(
            popup,
            text="إغلاق",
            font=FONTS["body_bold"],
            bg=COLORS["sky"],
            fg="#FFFFFF",
            bd=0,
            padx=24,
            pady=8,
            command=popup.destroy,
        ).pack(pady=(0, 14))

    # --------------------------------------------------------------------------
    # الصفحة 2: إدارة المنتجات والمخزون (Inventory Management)
    # --------------------------------------------------------------------------

    def _build_inventory_page(self, parent: tk.Frame) -> tk.Frame:
        page = tk.Frame(parent, bg=COLORS["bg"])

        # شريط تنبيه نفاد المخزون التلقائي
        self.low_stock_banner = tk.Label(
            page,
            text="",
            bg=COLORS["danger_bg"],
            fg=COLORS["danger_fg"],
            font=FONTS["body_bold"],
            pady=8,
            padx=14,
            anchor="e",
        )

        # بطاقة النموذج العلوي
        self.inv_form_card = tk.Frame(
            page, bg=COLORS["card"], highlightbackground=COLORS["border"], highlightthickness=1, padx=18, pady=14
        )
        self.inv_form_card.pack(fill="x", pady=(0, 14))
        form_card = self.inv_form_card

        self.inv_name_var = tk.StringVar()
        self.inv_price_var = tk.StringVar()
        self.inv_qty_var = tk.StringVar()

        inputs_row = tk.Frame(form_card, bg=COLORS["card"])
        inputs_row.pack(fill="x")

        tk.Label(inputs_row, text="الكمية:", bg=COLORS["card"], font=FONTS["body_bold"]).pack(side="right", padx=(6, 0))
        tk.Entry(inputs_row, textvariable=self.inv_qty_var, width=10, font=FONTS["body"], justify="center").pack(
            side="right", padx=(14, 6), ipady=4
        )

        tk.Label(inputs_row, text="السعر (ج.م):", bg=COLORS["card"], font=FONTS["body_bold"]).pack(side="right", padx=(6, 0))
        tk.Entry(inputs_row, textvariable=self.inv_price_var, width=12, font=FONTS["body"], justify="center").pack(
            side="right", padx=(14, 6), ipady=4
        )

        tk.Label(inputs_row, text="اسم المنتج:", bg=COLORS["card"], font=FONTS["body_bold"]).pack(side="right", padx=(6, 0))
        tk.Entry(inputs_row, textvariable=self.inv_name_var, width=28, font=FONTS["body"], justify="right").pack(
            side="right", padx=(14, 6), ipady=4
        )

        btns_row = tk.Frame(form_card, bg=COLORS["card"])
        btns_row.pack(fill="x", pady=(12, 0))

        tk.Button(
            btns_row,
            text="إضافة منتج جديد",
            font=FONTS["body_bold"],
            bg=COLORS["sky"],
            fg="#FFFFFF",
            bd=0,
            padx=16,
            pady=7,
            cursor="hand2",
            command=self._add_product,
        ).pack(side="right", padx=(0, 8))

        tk.Button(
            btns_row,
            text="تحديث بيانات المنتج المحدد",
            font=FONTS["body_bold"],
            bg=COLORS["navy"],
            fg="#FFFFFF",
            bd=0,
            padx=16,
            pady=7,
            cursor="hand2",
            command=self._update_selected_product,
        ).pack(side="right", padx=8)

        tk.Button(
            btns_row,
            text="حذف المنتج المحدد",
            font=FONTS["body_bold"],
            bg=COLORS["danger_fg"],
            fg="#FFFFFF",
            bd=0,
            padx=16,
            pady=7,
            cursor="hand2",
            command=self._delete_selected_product,
        ).pack(side="right", padx=8)

        tk.Button(
            btns_row,
            text="تفريغ الحقول",
            font=FONTS["body"],
            bg="#E2E8F0",
            fg=COLORS["text"],
            bd=0,
            padx=14,
            pady=7,
            cursor="hand2",
            command=self._clear_inventory_form,
        ).pack(side="left")

        # جدول عرض المنتجات Treeview
        table_card = tk.Frame(
            page, bg=COLORS["card"], highlightbackground=COLORS["border"], highlightthickness=1, padx=14, pady=14
        )
        table_card.pack(fill="both", expand=True)

        columns = ("status", "quantity", "price", "name", "id")
        self.inv_tree = ttk.Treeview(
            table_card,
            columns=columns,
            show="headings",
            style="Custom.Treeview",
            selectmode="browse",
        )
        self.inv_tree.heading("id", text="الكود")
        self.inv_tree.heading("name", text="اسم المنتج")
        self.inv_tree.heading("price", text="السعر (ج.م)")
        self.inv_tree.heading("quantity", text="الكمية المتاحة")
        self.inv_tree.heading("status", text="حالة المخزون")

        self.inv_tree.column("id", width=70, anchor="center")
        self.inv_tree.column("name", width=320, anchor="e")
        self.inv_tree.column("price", width=130, anchor="center")
        self.inv_tree.column("quantity", width=130, anchor="center")
        self.inv_tree.column("status", width=170, anchor="center")

        self.inv_tree.tag_configure("low_stock", background=COLORS["danger_bg"], foreground=COLORS["danger_fg"])
        self.inv_tree.tag_configure("normal_stock", background=COLORS["card"], foreground=COLORS["text"])

        tree_scroll = ttk.Scrollbar(table_card, orient="vertical", command=self.inv_tree.yview)
        self.inv_tree.configure(yscrollcommand=tree_scroll.set)
        tree_scroll.pack(side="left", fill="y")
        self.inv_tree.pack(side="right", fill="both", expand=True)

        self.inv_tree.bind("<<TreeviewSelect>>", self._on_inventory_select)

        return page

    def refresh_inventory_table(self) -> None:
        for item in self.inv_tree.get_children():
            self.inv_tree.delete(item)

        products = self.db.get_all_products()
        low_stock_names: list[str] = []

        for prod in products:
            qty = int(prod["quantity"])
            is_low = qty < LOW_STOCK_THRESHOLD
            status = "منخفض - قارب على النفاد" if is_low else "متاح"
            tag = "low_stock" if is_low else "normal_stock"
            if is_low:
                low_stock_names.append(f"{prod['name']} ({qty})")

            self.inv_tree.insert(
                "",
                "end",
                values=(status, qty, f"{prod['price']:.2f}", prod["name"], prod["id"]),
                tags=(tag,),
            )

        if low_stock_names:
            self.low_stock_banner.configure(
                text="تنبيه مخزون منخفض (أقل من 5 قطع): " + "  |  ".join(low_stock_names)
            )
            self.low_stock_banner.pack(fill="x", pady=(0, 12), before=self.inv_form_card)
        else:
            self.low_stock_banner.pack_forget()

    def _on_inventory_select(self, _event: tk.Event) -> None:
        selection = self.inv_tree.selection()
        if not selection:
            return
        values = self.inv_tree.item(selection[0], "values")
        # values order: (status, quantity, price, name, id)
        self.selected_product_id = int(values[4])
        self.inv_name_var.set(str(values[3]))
        self.inv_price_var.set(str(values[2]))
        self.inv_qty_var.set(str(values[1]))

    def _clear_inventory_form(self) -> None:
        self.selected_product_id = None
        self.inv_name_var.set("")
        self.inv_price_var.set("")
        self.inv_qty_var.set("")
        for sel in self.inv_tree.selection():
            self.inv_tree.selection_remove(sel)

    def _add_product(self) -> None:
        try:
            price = float(self.inv_price_var.get())
            qty = int(self.inv_qty_var.get())
            self.db.add_product(self.inv_name_var.get(), price, qty)
        except ValueError as err:
            msg = str(err) if "could not convert" not in str(err) and "invalid literal" not in str(err) else "يرجى إدخال قيم رقمية صحيحة للسعر والكمية."
            messagebox.showerror("خطأ في الإدخال", msg)
            return

        self._clear_inventory_form()
        self.refresh_inventory_table()
        if qty < LOW_STOCK_THRESHOLD:
            messagebox.showwarning("تنبيه مخزون", "تمت إضافة المنتج، وكميته الحالية أقل من 5 قطع!")

    def _update_selected_product(self) -> None:
        if self.selected_product_id is None:
            messagebox.showerror("تنبيه", "يرجى اختيار منتج من الجدول أولاً للتعديل.")
            return
        try:
            price = float(self.inv_price_var.get())
            qty = int(self.inv_qty_var.get())
            self.db.update_product(self.selected_product_id, self.inv_name_var.get(), price, qty)
        except ValueError as err:
            msg = str(err) if "could not convert" not in str(err) and "invalid literal" not in str(err) else "يرجى إدخال قيم رقمية صحيحة للسعر والكمية."
            messagebox.showerror("خطأ في التعديل", msg)
            return

        self._clear_inventory_form()
        self.refresh_inventory_table()
        if qty < LOW_STOCK_THRESHOLD:
            messagebox.showwarning("تنبيه مخزون", "تم التحديث، ولكن الكمية أقل من 5 قطع!")

    def _delete_selected_product(self) -> None:
        if self.selected_product_id is None:
            messagebox.showerror("تنبيه", "يرجى اختيار منتج من الجدول أولاً للحذف.")
            return
        if not messagebox.askyesno("تأكيد الحذف", "هل أنت متأكد من حذف المنتج المحدد؟"):
            return
        try:
            self.db.delete_product(self.selected_product_id)
        except ValueError as err:
            messagebox.showerror("تعذر الحذف", str(err))
            return

        self._clear_inventory_form()
        self.refresh_inventory_table()

    # --------------------------------------------------------------------------
    # الصفحة 3: الكاشير ونقطة البيع (Mini POS)
    # --------------------------------------------------------------------------

    def _build_pos_page(self, parent: tk.Frame) -> tk.Frame:
        page = tk.Frame(parent, bg=COLORS["bg"])
        page.columnconfigure(0, weight=7)
        page.columnconfigure(1, weight=5)
        page.rowconfigure(0, weight=1)

        # سلة الفاتورة (يسار)
        cart_card = tk.Frame(
            page, bg=COLORS["card"], highlightbackground=COLORS["border"], highlightthickness=1, padx=18, pady=18
        )
        cart_card.grid(row=0, column=0, sticky="nsew", padx=(0, 14))

        tk.Label(
            cart_card,
            text="سلة الفاتورة الحالية",
            bg=COLORS["card"],
            fg=COLORS["navy"],
            font=FONTS["subtitle"],
            anchor="e",
        ).pack(fill="x", pady=(0, 10))

        cart_cols = ("subtotal", "qty", "price", "name", "id")
        self.cart_tree = ttk.Treeview(
            cart_card, columns=cart_cols, show="headings", style="Custom.Treeview", selectmode="browse"
        )
        self.cart_tree.heading("id", text="الكود")
        self.cart_tree.heading("name", text="المنتج")
        self.cart_tree.heading("price", text="السعر")
        self.cart_tree.heading("qty", text="الكمية")
        self.cart_tree.heading("subtotal", text="الفرعي")

        self.cart_tree.column("id", width=55, anchor="center")
        self.cart_tree.column("name", width=220, anchor="e")
        self.cart_tree.column("price", width=85, anchor="center")
        self.cart_tree.column("qty", width=70, anchor="center")
        self.cart_tree.column("subtotal", width=100, anchor="center")
        self.cart_tree.pack(fill="both", expand=True)

        total_box = tk.Frame(cart_card, bg=COLORS["sky_light"], padx=14, pady=12)
        total_box.pack(fill="x", pady=(12, 10))

        self.pos_total_var = tk.StringVar(value="الإجمالي الكلي: 0.00 ج.م")
        tk.Label(
            total_box,
            textvariable=self.pos_total_var,
            bg=COLORS["sky_light"],
            fg=COLORS["navy"],
            font=(FONT_FAMILY, 16, "bold"),
        ).pack()

        cart_actions = tk.Frame(cart_card, bg=COLORS["card"])
        cart_actions.pack(fill="x")

        tk.Button(
            cart_actions,
            text="إتمام البيع وحفظ الفاتورة",
            font=FONTS["body_bold"],
            bg=COLORS["success"],
            fg="#FFFFFF",
            bd=0,
            padx=18,
            pady=10,
            cursor="hand2",
            command=self._checkout_pos,
        ).pack(side="right", fill="x", expand=True, padx=(8, 0))

        tk.Button(
            cart_actions,
            text="حذف المحدد من السلة",
            font=FONTS["body_bold"],
            bg=COLORS["danger_fg"],
            fg="#FFFFFF",
            bd=0,
            padx=14,
            pady=10,
            cursor="hand2",
            command=self._remove_from_cart,
        ).pack(side="left")

        # لوحة اختيار المنتجات (يمين)
        picker_card = tk.Frame(
            page, bg=COLORS["card"], highlightbackground=COLORS["border"], highlightthickness=1, padx=20, pady=18
        )
        picker_card.grid(row=0, column=1, sticky="nsew")

        tk.Label(
            picker_card,
            text="اختيار منتج وإضافته للفاتورة",
            bg=COLORS["card"],
            fg=COLORS["navy"],
            font=FONTS["subtitle"],
            anchor="e",
        ).pack(fill="x", pady=(0, 14))

        tk.Label(
            picker_card,
            text="اختر المنتج المتاح:",
            bg=COLORS["card"],
            fg=COLORS["text"],
            font=FONTS["body_bold"],
            anchor="e",
        ).pack(fill="x")

        self.pos_product_var = tk.StringVar()
        self.pos_product_combo = ttk.Combobox(
            picker_card,
            textvariable=self.pos_product_var,
            state="readonly",
            font=FONTS["body"],
            justify="right",
        )
        self.pos_product_combo.pack(fill="x", pady=(6, 14), ipady=4)
        self.pos_product_combo.bind("<<ComboboxSelected>>", self._on_pos_product_select)

        self.pos_stock_info_var = tk.StringVar(value="اختر منتجاً لعرض السعر والكمية المتاحة")
        tk.Label(
            picker_card,
            textvariable=self.pos_stock_info_var,
            bg="#F1F5F9",
            fg=COLORS["muted"],
            font=FONTS["body"],
            pady=10,
            padx=10,
        ).pack(fill="x", pady=(0, 14))

        tk.Label(
            picker_card,
            text="الكمية المطلوبة:",
            bg=COLORS["card"],
            fg=COLORS["text"],
            font=FONTS["body_bold"],
            anchor="e",
        ).pack(fill="x")

        self.pos_qty_var = tk.StringVar(value="1")
        tk.Entry(
            picker_card,
            textvariable=self.pos_qty_var,
            font=FONTS["body"],
            justify="center",
            bg="#F8FAFC",
            relief="solid",
            bd=1,
        ).pack(fill="x", pady=(6, 16), ipady=6)

        tk.Button(
            picker_card,
            text="إضافة إلى السلة",
            font=FONTS["body_bold"],
            bg=COLORS["sky"],
            fg="#FFFFFF",
            bd=0,
            pady=10,
            cursor="hand2",
            command=self._add_to_cart,
        ).pack(fill="x")

        self.pos_products_map: dict[str, dict] = {}
        return page

    def refresh_pos_products(self) -> None:
        products = self.db.get_all_products()
        self.pos_products_map.clear()
        labels: list[str] = []
        for prod in products:
            label = f"{prod['name']} — {prod['price']:.2f} ج (المتاح: {prod['quantity']})"
            self.pos_products_map[label] = prod
            labels.append(label)

        self.pos_product_combo["values"] = labels
        if labels:
            self.pos_product_combo.current(0)
            self._on_pos_product_select()
        else:
            self.pos_product_var.set("")
            self.pos_stock_info_var.set("لا توجد منتجات متاحة في المخزون.")

    def _on_pos_product_select(self, _event: tk.Event | None = None) -> None:
        selected_label = self.pos_product_var.get()
        prod = self.pos_products_map.get(selected_label)
        if not prod:
            return
        self.pos_stock_info_var.set(
            f"السعر: {prod['price']:.2f} ج.م   |   المتاح بالمخزون: {prod['quantity']} قطعة"
        )

    def _add_to_cart(self) -> None:
        selected_label = self.pos_product_var.get()
        prod = self.pos_products_map.get(selected_label)
        if not prod:
            messagebox.showerror("خطأ", "يرجى اختيار منتج أولاً.")
            return

        try:
            qty = int(self.pos_qty_var.get())
        except ValueError:
            messagebox.showerror("خطأ في الإدخال", "يرجى إدخال كمية رقمية صحيحة.")
            return

        if qty <= 0:
            messagebox.showerror("خطأ في الكمية", "يجب أن تكون الكمية أكبر من صفر.")
            return

        pid = int(prod["id"])
        existing_qty = self.cart[pid]["quantity"] if pid in self.cart else 0
        total_requested = existing_qty + qty
        available = int(prod["quantity"])

        if total_requested > available:
            messagebox.showerror(
                "نقص في المخزون",
                f"الكمية المطلوبة ({total_requested}) تتجاوز المتاح في المخزون ({available}) للمنتج '{prod['name']}'.",
            )
            return

        self.cart[pid] = {
            "product_id": pid,
            "name": prod["name"],
            "price": float(prod["price"]),
            "quantity": total_requested,
            "subtotal": round(float(prod["price"]) * total_requested, 2),
        }
        self.pos_qty_var.set("1")
        self._refresh_cart_view()

    def _remove_from_cart(self) -> None:
        sel = self.cart_tree.selection()
        if not sel:
            messagebox.showerror("تنبيه", "يرجى تحديد صف من السلة لحذفه.")
            return
        values = self.cart_tree.item(sel[0], "values")
        pid = int(values[4])
        if pid in self.cart:
            del self.cart[pid]
        self._refresh_cart_view()

    def _refresh_cart_view(self) -> None:
        for item in self.cart_tree.get_children():
            self.cart_tree.delete(item)

        total = 0.0
        for item in self.cart.values():
            total = round(total + item["subtotal"], 2)
            self.cart_tree.insert(
                "",
                "end",
                values=(
                    f"{item['subtotal']:.2f}",
                    item["quantity"],
                    f"{item['price']:.2f}",
                    item["name"],
                    item["product_id"],
                ),
            )
        self.pos_total_var.set(f"الإجمالي الكلي: {total:.2f} ج.م")

    def _checkout_pos(self) -> None:
        if not self.cart:
            messagebox.showerror("سلة فارغة", "أضف منتجات إلى السلة قبل إتمام البيع.")
            return

        items_list = list(self.cart.values())
        try:
            invoice_id, created_at, total = self.db.create_sale_invoice(items_list)
        except ValueError as err:
            messagebox.showerror("تعذر إتمام البيع", str(err))
            return

        invoice_text = self.db.format_pos_invoice(invoice_id, created_at, items_list, total)
        invoice_filename = os.path.join(
            os.path.dirname(os.path.abspath(__file__)),
            f"pos_invoice_{invoice_id}.txt",
        )
        with open(invoice_filename, "w", encoding="utf-8") as f:
            f.write(invoice_text)

        self.cart.clear()
        self._refresh_cart_view()
        self.refresh_pos_products()
        self._show_invoice_popup(f"فاتورة مبيعات #{invoice_id}", invoice_text)

    # --------------------------------------------------------------------------
    # الصفحة 4: صفحة فريق العمل (Team Members)
    # --------------------------------------------------------------------------

    def _build_team_page(self, parent: tk.Frame) -> tk.Frame:
        page = tk.Frame(parent, bg=COLORS["bg"])

        header_card = tk.Frame(
            page, bg=COLORS["navy"], padx=24, pady=20
        )
        header_card.pack(fill="x", pady=(0, 20))

        tk.Label(
            header_card,
            text="جامعة دمياط — كلية التربية النوعية",
            bg=COLORS["navy"],
            fg="#FFFFFF",
            font=(FONT_FAMILY, 19, "bold"),
        ).pack()
        tk.Label(
            header_card,
            text="قسم الحاسب الآلي — الفرقة الثالثة",
            bg=COLORS["navy"],
            fg=COLORS["sky_accent"],
            font=(FONT_FAMILY, 14, "bold"),
        ).pack(pady=(6, 0))

        grid_frame = tk.Frame(page, bg=COLORS["bg"])
        grid_frame.pack(fill="both", expand=True)
        for col in range(3):
            grid_frame.columnconfigure(col, weight=1)

        members = [
            ("01", "ميرام حسني نبهان", "تصميم النظام والبرمجة كائنية التوجه"),
            ("02", "هبة الله محمد شعيب", "قاعدة البيانات SQLite3 والمخزون"),
            ("03", "حنين محمود العوادلي", "واجهة المستخدم وتجربة Dashboard"),
            ("04", "مي ياسر معتمد", "وحدة نقطة البيع وإصدار الفواتير"),
            ("05", "ندى نبيل الزيني", "اختبار الجودة والتحقق من الأخطاء"),
        ]

        for idx, (num, name, role) in enumerate(members):
            row = idx // 3
            col = 2 - (idx % 3)  # ترتيب من اليمين لليسار
            card = tk.Frame(
                grid_frame,
                bg=COLORS["card"],
                highlightbackground=COLORS["border"],
                highlightthickness=1,
                padx=20,
                pady=22,
            )
            card.grid(row=row, column=col, sticky="nsew", padx=10, pady=10)

            tk.Label(
                card,
                text=f"عضو الفريق {num}",
                bg=COLORS["card"],
                fg=COLORS["sky"],
                font=FONTS["small"],
                anchor="e",
            ).pack(fill="x")

            tk.Label(
                card,
                text=name,
                bg=COLORS["card"],
                fg=COLORS["navy"],
                font=(FONT_FAMILY, 16, "bold"),
                anchor="e",
            ).pack(fill="x", pady=(6, 6))

            tk.Label(
                card,
                text=role,
                bg=COLORS["card"],
                fg=COLORS["muted"],
                font=FONTS["body"],
                anchor="e",
                wraplength=260,
                justify="right",
            ).pack(fill="x")

        return page


if __name__ == "__main__":
    app = CarWashPOSApp()
    app.mainloop()

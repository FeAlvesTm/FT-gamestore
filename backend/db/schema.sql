--
-- PostgreSQL database dump
--



-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

-- Started on 2026-11-19 13:18:49

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 219 (class 1259 OID 16723)
-- Name: games; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.games (
    appid integer NOT NULL,
    name text NOT NULL,
    developer text,
    publisher text,
    genre text,
    positive integer DEFAULT 0 NOT NULL,
    negative integer DEFAULT 0 NOT NULL,
    userscore integer,
    owners_min integer DEFAULT 0 NOT NULL,
    ccu integer DEFAULT 0 NOT NULL,
    price_cents integer DEFAULT 0 NOT NULL,
    initial_cents integer DEFAULT 0 NOT NULL,
    discount integer DEFAULT 0 NOT NULL,
    crawled_at timestamp with time zone DEFAULT now() NOT NULL,
    price_synced_at timestamp with time zone,
    tags text,
    CONSTRAINT games_ccu_ok CHECK ((ccu >= 0)),
    CONSTRAINT games_discount_ok CHECK (((discount >= 0) AND (discount <= 100))),
    CONSTRAINT games_negative_ok CHECK ((negative >= 0)),
    CONSTRAINT games_owners_ok CHECK ((owners_min >= 0)),
    CONSTRAINT games_positive_ok CHECK ((positive >= 0)),
    CONSTRAINT games_preco_ok CHECK (((price_cents >= 0) AND (initial_cents >= 0))),
    CONSTRAINT games_userscore_ok CHECK (((userscore IS NULL) OR ((userscore >= 0) AND (userscore <= 100))))
);


--
-- TOC entry 225 (class 1259 OID 17290)
-- Name: order_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_items (
    id integer NOT NULL,
    order_id integer NOT NULL,
    appid integer NOT NULL,
    game_name text NOT NULL,
    header_image text,
    price_cents integer NOT NULL
);


--
-- TOC entry 224 (class 1259 OID 17289)
-- Name: order_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.order_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5062 (class 0 OID 0)
-- Dependencies: 224
-- Name: order_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.order_items_id_seq OWNED BY public.order_items.id;


--
-- TOC entry 223 (class 1259 OID 17271)
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    id integer NOT NULL,
    user_id integer NOT NULL,
    mp_order_id text,
    total_cents integer NOT NULL,
    status text DEFAULT 'pendente'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    codigo text
);


--
-- TOC entry 222 (class 1259 OID 17270)
-- Name: orders_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.orders_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5063 (class 0 OID 0)
-- Dependencies: 222
-- Name: orders_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.orders_id_seq OWNED BY public.orders.id;


--
-- TOC entry 221 (class 1259 OID 17134)
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- TOC entry 220 (class 1259 OID 17133)
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5064 (class 0 OID 0)
-- Dependencies: 220
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- TOC entry 4883 (class 2604 OID 17293)
-- Name: order_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items ALTER COLUMN id SET DEFAULT nextval('public.order_items_id_seq'::regclass);


--
-- TOC entry 4880 (class 2604 OID 17274)
-- Name: orders id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders ALTER COLUMN id SET DEFAULT nextval('public.orders_id_seq'::regclass);


--
-- TOC entry 4878 (class 2604 OID 17137)
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- TOC entry 4892 (class 2606 OID 16754)
-- Name: games games_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.games
    ADD CONSTRAINT games_pkey PRIMARY KEY (appid);


--
-- TOC entry 4909 (class 2606 OID 17302)
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- TOC entry 4905 (class 2606 OID 17288)
-- Name: orders orders_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_codigo_key UNIQUE (codigo);


--
-- TOC entry 4907 (class 2606 OID 17285)
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- TOC entry 4901 (class 2606 OID 17149)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 4903 (class 2606 OID 17147)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 4893 (class 1259 OID 16759)
-- Name: idx_games_ccu; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_games_ccu ON public.games USING btree (ccu DESC);


--
-- TOC entry 4894 (class 1259 OID 16760)
-- Name: idx_games_em_promocao; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_games_em_promocao ON public.games USING btree (discount DESC) WHERE (discount > 0);


--
-- TOC entry 4895 (class 1259 OID 16757)
-- Name: idx_games_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_games_name ON public.games USING btree (lower(name));


--
-- TOC entry 4896 (class 1259 OID 16758)
-- Name: idx_games_owners; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_games_owners ON public.games USING btree (owners_min DESC);


--
-- TOC entry 4897 (class 1259 OID 16755)
-- Name: idx_games_positive; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_games_positive ON public.games USING btree (positive DESC);


--
-- TOC entry 4898 (class 1259 OID 16756)
-- Name: idx_games_ratio; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_games_ratio ON public.games USING btree ((((positive)::double precision / (GREATEST((positive + negative), 1))::double precision)) DESC);


--
-- TOC entry 4899 (class 1259 OID 17150)
-- Name: users_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_email_idx ON public.users USING btree (email);


-- Completed on 2026-11-19 13:18:49

--
-- PostgreSQL database dump complete
--



